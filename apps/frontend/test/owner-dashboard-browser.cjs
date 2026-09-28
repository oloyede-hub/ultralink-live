// Run against a local frontend build. Every application API response is intercepted with synthetic fixtures.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const origin = process.env.OWNER_TEST_URL || 'http://127.0.0.1:3105';
if (!['localhost', '127.0.0.1'].includes(new URL(origin).hostname))
  throw Error('Local frontend only.');
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ultralink-owner-test-'));
const workspaceId = '11111111-1111-4111-8111-111111111111',
  caseId = '22222222-2222-4222-8222-222222222222';
let chrome,
  ws,
  call,
  role = 'OWNER',
  failUpcoming = false,
  empty = false,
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
  if (p.endsWith('/dashboard/owner')) {
    const item = {
      id: caseId,
      reference: 'UL-TEST',
      examination: 'Abdominal ultrasound',
      patientReference: 'TEST-ONLY',
      operator: 'Test Operator',
      expert: 'Test Expert',
      priority: 'HIGH',
      status: 'LIVE',
      createdAt: new Date().toISOString(),
    };
    return {
      generatedAt: new Date().toISOString(),
      timezone: 'Africa/Lagos',
      metrics: {
        openCases: empty ? 0 : 24,
        highPriorityCases: empty ? 0 : 3,
        liveSessions: empty ? 0 : 2,
        scheduledSessions: empty ? 0 : 4,
        awaitingExpert: empty ? 0 : 5,
        todaysCases: empty ? 0 : 14,
        todaysCompletedCases: empty ? 0 : 9,
      },
      activeCollaborations: empty
        ? []
        : [
            {
              ...item,
              sessionId: 'test-session',
              startedAt: new Date(Date.now() - 720000).toISOString(),
            },
          ],
      attentionCases: empty
        ? []
        : [{ ...item, reason: 'Waiting for expert', since: new Date().toISOString() }],
      todaysSchedule: empty
        ? []
        : [
            {
              ...item,
              collaborationId: 'test-schedule',
              startsAt: new Date().toISOString(),
              scheduleStatus: 'Confirmed',
            },
          ],
      recentCases: empty ? [] : [item],
      teamSummary: failUpcoming ? null : { experts: 8, operators: 5, managers: 2, total: 16 },
    };
  }
  if (p.endsWith('/auth/refresh')) return { accessToken: 'synthetic-test-token' };
  if (p.endsWith('/auth/me')) return user();
  if (p.endsWith('/workspaces/me')) return membership();
  if (p.endsWith('/workspaces/all')) return [membership()];
  if (p.endsWith('/profile')) return { ...user(), profileCompleted: true };
  if (p.includes('notifications')) return [];
  if (p.endsWith('/cases'))
    return {
      items: [{ id: caseId, title: 'Test clinical case', reference: 'UL-TEST', status: 'OPEN' }],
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
        data.error ? entry.reject(Error(data.error.message)) : entry.resolve(data.result);
      }
      if (data.method === 'Fetch.requestPaused') {
        const { requestId, request } = data.params,
          url = new URL(request.url);
        if (!/\/(auth|workspaces|profile|notifications)(\/|$)/.test(url.pathname))
          return void call('Fetch.continueRequest', { requestId });
        calls.push({ path: url.pathname, method: request.method });
        const error = failUpcoming && url.searchParams.get('section') === 'upcoming';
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
      throw Error(
        'Browser condition timed out: ' +
          expression +
          ' BODY: ' +
          (await evaluate('location.href + document.body.innerText')) +
          ' API: ' +
          JSON.stringify(calls),
      );
    };
    const navigate = async () => {
      await call('Page.navigate', { url: origin + '/dashboard' });
      await pause(500);
      await until('document.body.innerText.includes("keep collaborations moving")');
    };
    const click = (text) =>
      evaluate(
        'Array.from(document.querySelectorAll("button,a")).find(e=>e.textContent.trim().startsWith(' +
          JSON.stringify(text) +
          '))?.click()',
      );
    await navigate();
    await until('document.body.innerText.includes("UL-TEST")');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
    assert.equal(await evaluate('document.body.innerText.includes("Owner ID")'), false);
    await call('Emulation.setDeviceMetricsOverride', {
      width: 1536,
      height: 1024,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await pause(200);
    fs.writeFileSync(
      path.join(os.tmpdir(), 'ultralink-owner-desktop.png'),
      Buffer.from((await call('Page.captureScreenshot', { format: 'png' })).data, 'base64'),
    );
    await click('Request Expert');
    await until(
      'document.querySelector("[role=dialog]")?.innerText.includes("Choose a clinical case")',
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
    await until('!document.querySelector("[role=dialog]")');
    await click('Schedule Collaboration');
    await until(
      'document.querySelector("[role=dialog]")?.innerText.includes("Choose a clinical case")',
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
    await until('!document.querySelector("[role=dialog]")');
    await click('Invite Team Member');
    await until('document.querySelector("[role=dialog]")?.innerText.includes("Invite Member")');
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
    await until('!document.querySelector("[role=dialog]")');
    await call('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true,
    });
    await pause(200);
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
    assert.equal(
      await evaluate(
        'Array.from(document.querySelectorAll("table")).every(e => !e.getBoundingClientRect().height)',
      ),
      true,
    );
    fs.writeFileSync(
      path.join(os.tmpdir(), 'ultralink-owner-mobile.png'),
      Buffer.from((await call('Page.captureScreenshot', { format: 'png' })).data, 'base64'),
    );
    failUpcoming = true;
    await navigate();
    await until('document.body.innerText.includes("This section couldn")');
    assert.equal(await evaluate('document.body.innerText.includes("UL-TEST")'), true);
    failUpcoming = false;
    await click('Try again');
    await until('!document.body.innerText.includes("This section couldn")');
    empty = true;
    await navigate();
    await until('document.body.innerText.includes("No live collaborations right now.")');
    for (const text of [
      'Everything is up to date.',
      'No collaborations scheduled for today.',
      'No clinical cases have been created yet.',
    ])
      assert.equal(
        await evaluate('document.body.innerText.includes(' + JSON.stringify(text) + ')'),
        true,
      );
    assert.equal(
      calls.some(
        (request) => request.path.includes('/media/token') || request.path.endsWith('/join'),
      ),
      false,
    );
    console.log(
      'Passed owner dashboard browser checks: desktop/mobile, case-picker actions, invitation dialog, partial failure and retry, empty states, no automatic media access.',
    );
  } finally {
    if (call && ws?.readyState === WebSocket.OPEN) await call('Browser.close').catch(() => {});
    ws?.close();
    chrome?.kill();
    await pause(500);
    assert.equal(path.dirname(profile), path.resolve(os.tmpdir()));
    assert.ok(path.basename(profile).startsWith('ultralink-owner-test-'));
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    } catch {
      console.error('Temporary Chrome profile remains at ' + profile);
    }
  }
}
run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
