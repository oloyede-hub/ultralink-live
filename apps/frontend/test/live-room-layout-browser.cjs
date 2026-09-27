/* eslint-disable @typescript-eslint/no-require-imports */
// Run against a local frontend build. Every application API response is intercepted with synthetic fixtures.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const origin = process.env.ROOM_TEST_URL || 'http://127.0.0.1:3105';
if (!['localhost', '127.0.0.1'].includes(new URL(origin).hostname))
  throw Error('Local frontend only.');
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ultralink-room-layout-test-'));
const workspaceId = '11111111-1111-4111-8111-111111111111',
  caseId = '22222222-2222-4222-8222-222222222222';
let chrome,
  ws,
  call,
  role = 'OPERATOR',
  ended = false,
  calls = [];
const user = () => ({
  id: 'test-user',
  firstName: 'Test',
  lastName: role,
  email: 'test@example.invalid',
  role: 'USER',
  emailVerified: true,
});
const membership = () => ({
  workspace: {
    id: workspaceId,
    ownerId: role === 'OWNER' ? 'test-user' : 'other',
    name: 'Test Diagnostic Centre',
    slug: 'test',
  },
  member: { id: 'test-member', userId: 'test-user', workspaceId, role },
});
function fixture(url) {
  const p = url.pathname;
  if (p.endsWith('/auth/refresh')) return { accessToken: 'synthetic-test-token' };
  if (p.endsWith('/auth/me')) return user();
  if (p.endsWith('/workspaces/me')) return membership();
  if (p.endsWith('/workspaces/all')) return [membership()];
  if (p.endsWith('/profile')) return { ...user(), profileCompleted: true };
  if (p.includes('notifications')) return [];
  if (p.endsWith('/live-sessions/test-session'))
    return {
      id: 'test-session',
      caseId,
      title: 'Synthetic abdominal ultrasound session',
      reference: 'UL-TEST',
      patientReference: 'TEST-PATIENT',
      priority: 'HIGH',
      status: ended ? 'ENDED' : 'ACTIVE',
      startedAt: new Date(Date.now() - 60000).toISOString(),
      endedAt: null,
      participants: [
        {
          id: 'operator',
          userId: role === 'OPERATOR' ? 'test-user' : 'other-user',
          name: 'Test Operator',
          role: 'HOST',
          online: true,
          joinedAt: new Date().toISOString(),
        },
        {
          id: 'expert',
          userId: role === 'EXPERT' ? 'test-user' : 'other-expert',
          name: 'Test Expert',
          role: 'EXPERT',
          online: true,
          joinedAt: new Date().toISOString(),
        },
      ],
    };
  if (p.endsWith('/cases/' + caseId))
    return {
      id: caseId,
      title: 'Synthetic abdominal ultrasound session',
      reference: 'UL-TEST',
      patientReference: 'TEST-PATIENT',
      modality: 'ultrasound',
      priority: 'urgent',
      clinicalHistory: 'Synthetic clinical history',
      clinicalQuestion: 'Synthetic clinical question',
      attachments: [],
    };
  if (p.endsWith('/messages') || p.endsWith('/captures')) return [];
  if (p.endsWith('/media/phone')) return { paired: false };
  if (p.endsWith('/cases'))
    return {
      items: [{ id: caseId, title: 'Ultrasound test case', reference: 'UL-TEST', status: 'OPEN' }],
      total: 1,
      page: 1,
      pageSize: 10,
    };
  return {};
}
async function run() {
  try {
    chrome = spawn(
      process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
      [
        '--headless=new',
        '--no-first-run',
        '--no-default-browser-check',
        '--remote-debugging-port=0',
        '--user-data-dir=' + profile,
        'about:blank',
      ],
      { windowsHide: true, stdio: 'ignore' },
    );
    let port;
    for (let i = 0; i < 100; i++) {
      try {
        port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0];
        break;
      } catch {
        await pause(100);
      }
    }
    assert.ok(port);
    const pages = await (await fetch('http://127.0.0.1:' + port + '/json')).json();
    ws = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });
    let sequence = 0;
    const pending = new Map();
    call = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const id = ++sequence,
          timer = setTimeout(() => {
            pending.delete(id);
            reject(Error('Timed out: ' + method));
          }, 45000);
        pending.set(id, { resolve, reject, timer });
        ws.send(JSON.stringify({ id, method, params }));
      });
    ws.onmessage = async (event) => {
      const data = JSON.parse(event.data);
      if (data.id && pending.has(data.id)) {
        const entry = pending.get(data.id);
        pending.delete(data.id);
        clearTimeout(entry.timer);
        if (data.error) entry.reject(Error(data.error.message));
        else entry.resolve(data.result);
      }
      if (data.method === 'Fetch.requestPaused') {
        const { requestId, request } = data.params,
          url = new URL(request.url);
        if (!/\/(auth|workspaces|profile|notifications)(\/|$)/.test(url.pathname))
          return void call('Fetch.continueRequest', { requestId });
        calls.push({ path: url.pathname, method: request.method });
        const error = false;
        await call('Fetch.fulfillRequest', {
          requestId,
          responseCode: request.method === 'OPTIONS' ? 204 : error ? 500 : 200,
          responseHeaders: [
            { name: 'Content-Type', value: 'application/json' },
            { name: 'Access-Control-Allow-Origin', value: origin },
            { name: 'Access-Control-Allow-Credentials', value: 'true' },
            { name: 'Access-Control-Allow-Headers', value: 'Authorization,Content-Type,Accept' },
            { name: 'Access-Control-Allow-Methods', value: 'GET,POST,OPTIONS' },
          ],
          body:
            request.method === 'OPTIONS'
              ? ''
              : Buffer.from(
                  JSON.stringify(error ? { message: 'Test failure' } : fixture(url)),
                ).toString('base64'),
        });
      }
    };
    await call('Page.enable');
    await call('Network.enable');
    await call('Page.addScriptToEvaluateOnNewDocument', {
      source: 'localStorage.setItem("theme", "light")',
    });
    await call('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-color-scheme', value: 'light' }],
    });
    await call('Network.setBlockedURLs', { urls: ['*socket.io*'] });
    await call('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
    await call('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 1050,
      deviceScaleFactor: 1,
      mobile: false,
    });
    const evaluate = async (expression) => {
      const result = await call('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      if (result.exceptionDetails)
        throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      return result.result.value;
    };
    const until = async (expression) => {
      for (let i = 0; i < 150; i++) {
        try {
          if (await evaluate(expression)) return;
        } catch {}
        await pause(200);
      }
      throw Error('Browser condition timed out: ' + expression);
    };
    const navigate = async () => {
      await call('Page.navigate', { url: origin + '/dashboard/live-sessions/test-session' });
      await pause(500);
      await until('!!document.querySelector("[data-workspace-role]")');
    };
    const openPanel = (label) =>
      evaluate(
        'Array.from(document.querySelectorAll("header button, footer button")).find(e=>e.getAttribute("aria-label")===' +
          JSON.stringify(label) +
          ')?.click()',
      );
    const screenshot = async (name) => {
      await pause(250);
      const shot = await call('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(os.tmpdir(), name), Buffer.from(shot.data, 'base64'));
    };
    for (const nextRole of ['OPERATOR', 'EXPERT']) {
      role = nextRole;
      ended = false;
      await navigate();
      await until('!!document.querySelector("[role=dialog]")');
      assert.equal(
        await evaluate('!!document.querySelector("[data-waiting-room]")'),
        false,
        'Preflight is a modal instead of a separate page',
      );
      assert.equal(
        await evaluate('document.body.innerText.includes("Ready to collaborate?")'),
        true,
      );
      assert.equal(
        await evaluate('!!document.querySelector("[data-media-stage]")'),
        true,
        'Full-page ultrasound stage remains behind the modal',
      );
      await call('Input.dispatchKeyEvent', {
        type: 'keyDown',
        key: 'Escape',
        code: 'Escape',
        windowsVirtualKeyCode: 27,
      });
      await call('Input.dispatchKeyEvent', {
        type: 'keyUp',
        key: 'Escape',
        code: 'Escape',
        windowsVirtualKeyCode: 27,
      });
      await pause(200);
      assert.equal(
        await evaluate('!!document.querySelector("[role=dialog]")'),
        true,
        'Required preflight cannot be dismissed with Escape',
      );
      await call('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x: 5,
        y: 5,
        button: 'left',
        clickCount: 1,
      });
      await call('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x: 5,
        y: 5,
        button: 'left',
        clickCount: 1,
      });
      assert.equal(
        await evaluate('!!document.querySelector("[role=dialog]")'),
        true,
        'Required preflight cannot be dismissed outside',
      );
      assert.equal(
        await evaluate(
          'Array.from(document.querySelectorAll("footer button")).some(e=>e.getAttribute("aria-label")==="More")',
        ),
        true,
        'More exposes setup',
      );
      if (nextRole === 'EXPERT') {
        const labels = await evaluate(
          'Array.from(document.querySelectorAll("nav[aria-label] button")).map(e=>e.getAttribute("aria-label"))',
        );
        for (const tool of [
          'Pointer',
          'Annotate',
          'Measure',
          'Arrow',
          'Text',
          'Rectangle',
          'Circle',
          'Undo',
          'Clear',
        ])
          assert.ok(labels.includes(tool), 'Supported tool: ' + tool);
      }
      assert.equal(
        await evaluate(
          'Array.from(document.querySelectorAll("button")).find(e=>e.textContent.trim()==="Join Collaboration").disabled',
        ),
        true,
        'Join still requires device and network checks',
      );
      assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
      await screenshot('ultralink-' + nextRole.toLowerCase() + '-waiting.png');
      assert.equal(
        await evaluate(`(() => {
        const reference = document.createElement('div'); reference.className = 'dark'; document.body.append(reference);
        const expected = getComputedStyle(reference), actual = getComputedStyle(document.querySelector('section.collaboration-surface'));
        const matches = ['--background', '--card', '--foreground', '--primary', '--border'].every(key => actual.getPropertyValue(key) === expected.getPropertyValue(key));
        reference.remove(); return matches;
      })()`),
        true,
        'Room shares design-system dark tokens',
      );
      // Stress the toolbar with camera/end controls without joining a real media session.
      await evaluate(`(() => {
        const group = document.querySelector('.room-media-controls');
        for (const label of ['Camera off', 'End Session']) {
          const extra = group.querySelector('button').cloneNode(true);
          extra.dataset.layoutStress = 'true'; extra.lastChild.textContent = label; group.append(extra);
        }
        return true;
      })()`);
      for (const [width, height] of [
        [1920, 1080],
        [1440, 900],
        [1366, 768],
        [1280, 720],
        [1024, 600],
        [768, 1024],
        [640, 720],
        [390, 844],
        [320, 568],
        [844, 390],
      ]) {
        await call('Emulation.setDeviceMetricsOverride', {
          width,
          height,
          deviceScaleFactor: 1,
          mobile: width < 1024,
        });
        await pause(100);
        const overflow = await evaluate(
          `Array.from(document.querySelectorAll('.room-toolbar, .room-toolbar-clinical, .room-toolbar-panels, .room-media-controls, .room-tool-rail')).filter(e => e.getBoundingClientRect().width > 0 && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)).map(e => ({className:e.className, width:e.clientWidth, scrollWidth:e.scrollWidth, height:e.clientHeight, scrollHeight:e.scrollHeight}))`,
        );
        assert.deepEqual(
          overflow,
          [],
          nextRole +
            ' controls fit without scrolling at ' +
            width +
            'x' +
            height +
            ': ' +
            JSON.stringify(overflow),
        );
        assert.equal(
          await evaluate('document.documentElement.scrollWidth <= innerWidth'),
          true,
          'Page fits ' + width,
        );
      }
      await evaluate(
        `document.querySelectorAll('[data-layout-stress]').forEach(e=>e.remove()); true`,
      );

      for (const width of [768, 390]) {
        await call('Emulation.setDeviceMetricsOverride', {
          width,
          height: 844,
          deviceScaleFactor: 1,
          mobile: true,
        });
        assert.equal(
          await evaluate('document.documentElement.scrollWidth <= innerWidth'),
          true,
          'Preflight modal fits ' + width,
        );
      }
      await call('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 1050,
        deviceScaleFactor: 1,
        mobile: false,
      });
      // Ended fixture exposes the actual shared room without opening any real media session.
      ended = true;
      await navigate();
      await until('!!document.querySelector("[data-media-stage]")');
      assert.equal(
        await evaluate('document.querySelector("[data-workspace-role]").dataset.workspaceRole'),
        nextRole.toLowerCase(),
      );
      assert.equal(await evaluate('!!document.querySelector("[data-waiting-room]")'), false);
      assert.equal(
        await evaluate(
          'document.querySelector("aside[aria-label=\\\"Collaboration details\\\"]").hidden',
        ),
        true,
        'Drawer closed by default',
      );
      const fullWidth = await evaluate(
        'document.querySelector("[data-media-stage]").getBoundingClientRect().width',
      );
      assert.equal(
        await evaluate(
          '!!document.querySelector("nav[aria-label=\\\"Clinical annotation tools\\\"]")',
        ),
        nextRole === 'EXPERT',
        'Role gates clinical rail',
      );
      assert.equal(
        await evaluate('!!document.querySelector("[aria-label=\\\"Secondary video feeds\\\"]")'),
        false,
        'No empty secondary feeds',
      );
      await openPanel('Open case details');
      await until('document.body.innerText.includes("Synthetic clinical history")');
      assert.ok(
        (await evaluate(
          'document.querySelector("[data-media-stage]").getBoundingClientRect().width',
        )) < fullWidth,
        'Only open drawer reduces desktop stage',
      );
      // Close button uses an accessible label rather than visible text.
      await evaluate('document.querySelector("button[aria-label=\\\"Close panel\\\"]").click()');
      await until(
        'document.querySelector("[data-media-stage]").getBoundingClientRect().width === ' +
          fullWidth,
      );
      await openPanel('Chat');
      await until('!!document.querySelector("textarea[aria-label=\\\"Session message\\\"]")');
      await evaluate(
        'window.draftNode = document.querySelector("textarea[aria-label=\\\"Session message\\\"]"); true',
      );
      await openPanel('Chat');
      await openPanel('Chat');
      assert.equal(
        await evaluate(
          'document.querySelector("textarea[aria-label=\\\"Session message\\\"]") === window.draftNode',
        ),
        true,
        'Desktop closing preserves draft editor',
      );
      await openPanel('Participants');
      assert.equal(await evaluate('document.body.innerText.includes("Test Expert")'), true);
      await screenshot('ultralink-' + nextRole.toLowerCase() + '-room.png');
      for (const width of [768, 390]) {
        await call('Emulation.setDeviceMetricsOverride', {
          width,
          height: 844,
          deviceScaleFactor: 1,
          mobile: true,
        });
        await until('!!document.querySelector("[role=dialog]")');
        assert.equal(
          await evaluate('document.documentElement.scrollWidth <= innerWidth'),
          true,
          'Sheet fits ' + width,
        );
        await evaluate(
          'document.querySelector("[role=dialog] button[aria-label=\\\"Close panel\\\"]").click()',
        );
        await until('!document.querySelector("[role=dialog]")');
        assert.equal(
          await evaluate('document.documentElement.scrollWidth <= innerWidth'),
          true,
          'Room fits ' + width,
        );
        if (nextRole === 'EXPERT') {
          await pause(250); // Let the closing sheet release its pointer lock before opening another popup.
          const point = await evaluate(
            `(() => { const button = Array.from(document.querySelectorAll('button')).find(e => e.getAttribute('aria-label') === 'Additional annotation tools'); const r = button.getBoundingClientRect(); return { x:r.x+r.width/2, y:r.y+r.height/2 }; })()`,
          );
          await call('Input.dispatchMouseEvent', {
            type: 'mousePressed',
            ...point,
            button: 'left',
            clickCount: 1,
          });
          await call('Input.dispatchMouseEvent', {
            type: 'mouseReleased',
            ...point,
            button: 'left',
            clickCount: 1,
          });
          try {
            await until('!!document.querySelector("[role=menu]")');
          } catch (error) {
            await screenshot('ultralink-menu-failure.png');
            console.error(
              await evaluate(
                `({pointerEvents:document.body.style.pointerEvents, hit:document.elementFromPoint(${point.x},${point.y})?.outerHTML})`,
              ),
            );
            throw error;
          }
          const tools = await evaluate(`document.querySelector('[role=menu]').innerText`);
          for (const tool of ['Arrow', 'Rectangle', 'Circle', 'Text', 'Undo', 'Clear'])
            assert.ok(tools.includes(tool), 'Mobile menu retains ' + tool);
          await call('Input.dispatchKeyEvent', {
            type: 'keyDown',
            key: 'Escape',
            code: 'Escape',
            windowsVirtualKeyCode: 27,
          });
          await call('Input.dispatchKeyEvent', {
            type: 'keyUp',
            key: 'Escape',
            code: 'Escape',
            windowsVirtualKeyCode: 27,
          });
          await until('!document.querySelector("[role=menu]")');
        }

        await openPanel('Chat');
        await until('!!document.querySelector("[role=dialog]")');
        assert.equal(
          await evaluate(
            'document.querySelector("textarea[aria-label=\\\"Session message\\\"]") === window.draftNode',
          ),
          true,
          'Responsive sheet preserves draft editor',
        );
        await screenshot('ultralink-' + nextRole.toLowerCase() + '-' + width + '.png');
      }
      await evaluate(
        'document.querySelector("[role=dialog] button[aria-label=\\\"Close panel\\\"]").click()',
      );
      await call('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 1050,
        deviceScaleFactor: 1,
        mobile: false,
      });
    }
    assert.equal(
      calls.some((request) => /\/media\/token|\/join$/.test(request.path)),
      false,
      'No automatic media connection',
    );
    console.log(
      'Passed room browser checks: shared dark tokens, scroll-free controls at 10 viewport sizes, mandatory preflight modal, all supported role tools, optional drawer, responsive sheets, persistent editors, real case context, no fake feeds, and no automatic media connection.',
    );
  } finally {
    if (call && ws?.readyState === WebSocket.OPEN) await call('Browser.close').catch(() => {});
    ws?.close();
    chrome?.kill();
    if (chrome?.exitCode === null)
      await Promise.race([new Promise((resolve) => chrome.once('exit', resolve)), pause(5000)]);
    await pause(500);
    assert.equal(path.dirname(profile), path.resolve(os.tmpdir()));
    assert.ok(path.basename(profile).startsWith('ultralink-room-layout-test-'));
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 });
  }
}
run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
