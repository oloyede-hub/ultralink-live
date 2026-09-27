// Run against a local frontend build. Every application API response is intercepted with synthetic fixtures.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const origin = process.env.HUB_TEST_URL || 'http://127.0.0.1:3105';
if (!['localhost', '127.0.0.1'].includes(new URL(origin).hostname))
  throw Error('Local frontend only.');
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ultralink-hub-test-'));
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
  if (p.endsWith('/auth/refresh')) return { accessToken: 'synthetic-test-token' };
  if (p.endsWith('/auth/me')) return user();
  if (p.endsWith('/workspaces/me')) return membership();
  if (p.endsWith('/workspaces/all')) return [membership()];
  if (p.endsWith('/profile')) return { ...user(), profileCompleted: true };
  if (p.includes('notifications')) return [];
  if (p.endsWith('/live-collaboration')) {
    const section = url.searchParams.get('section');
    const base = {
      id: 'test-session',
      caseId,
      workspaceId,
      workspaceName: 'Test Diagnostic Centre',
      caseTitle: 'Ultrasound test collaboration',
      caseReference: 'UL-TEST',
      examination: 'Abdominal ultrasound',
      priority: 'HIGH',
      experts: [{ id: 'test-expert', name: 'Dr. Test Expert', avatarUrl: null }],
      canRespond: false,
      canReviewRequest: true,
      canViewSession: true,
      canJoin: true,
      incoming: false,
      createdAt: new Date().toISOString(),
      startsAt: new Date(Date.now() - 60000).toISOString(),
      endsAt: null,
      sessionId: 'test-session',
      expertise: 'Abdominal imaging',
      requesterName: 'Test Operator',
    };
    const item =
      section === 'active'
        ? { ...base, kind: 'session', status: 'ACTIVE' }
        : section === 'upcoming'
          ? {
              ...base,
              id: 'test-appointment',
              kind: 'scheduled',
              status: 'ACCEPTED',
              startsAt: new Date(Date.now() + 3600000).toISOString(),
              sessionId: null,
              canJoin: false,
            }
          : section === 'requests'
            ? {
                ...base,
                id: 'test-request',
                kind: 'request',
                status: 'PENDING',
                canJoin: false,
                incoming: role === 'EXPERT',
                canRespond: role === 'EXPERT',
              }
            : {
                ...base,
                id: 'test-ended',
                kind: 'session',
                status: 'ENDED',
                endsAt: new Date().toISOString(),
                canJoin: false,
              };
    return {
      items: empty ? [] : [item],
      total: empty ? 0 : 1,
      page: 1,
      pageSize: section === 'recent' ? 6 : 3,
    };
  }
  const expert = {
    id: 'test-expert',
    userId: 'expert-user',
    name: 'Dr. Test Expert',
    title: 'Radiologist',
    profession: 'Radiologist',
    specialty: 'Abdominal Imaging',
    online: true,
    assigned: true,
  };
  const startsAt = new Date(Date.now() + 7200000).toISOString();
  if (p.endsWith('/cases/' + caseId))
    return {
      id: caseId,
      workspaceId,
      title: 'Ultrasound test case',
      reference: 'UL-TEST',
      status: 'OPEN',
      priority: 'urgent',
      modality: 'ultrasound',
      attachments: [],
      patientReference: 'TEST-ONLY',
    };
  if (p.endsWith('/available-experts') || p.endsWith('/collaboration-experts')) return [expert];
  if (p.endsWith('/collaboration-slots')) return [{ startsAt, available: true }];
  if (p.endsWith('/live-expert-requests') || p.endsWith('/live-expert-requests/test-request'))
    return {
      id: 'test-request',
      caseId,
      workspaceId,
      expert,
      status: 'pending',
      expiresAt: new Date(Date.now() + 600000).toISOString(),
      caseTitle: 'Ultrasound test case',
      caseReference: 'UL-TEST',
      createdAt: new Date().toISOString(),
    };
  if (p.endsWith('/collaborations') || p.endsWith('/collaborations/test-schedule'))
    return {
      id: 'test-schedule',
      caseId,
      workspaceId,
      expert,
      status: 'pending',
      startsAt,
      endsAt: new Date(Date.now() + 9000000).toISOString(),
      caseTitle: 'Ultrasound test case',
      caseReference: 'UL-TEST',
      requesterUserId: 'test-user',
      requesterName: 'Test Operator',
      canCancel: true,
      canJoin: false,
      createdAt: new Date().toISOString(),
      message: '',
      timezone: 'Africa/Lagos',
    };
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
      throw Error('Browser condition timed out: ' + expression);
    };
    const navigate = async () => {
      await call('Page.navigate', { url: origin + '/dashboard/live-collaboration' });
      await pause(500);
      await until('document.body.innerText.includes("Expert guidance, wherever you are")');
    };
    const click = (text) =>
      evaluate(
        'Array.from(document.querySelectorAll("button,a")).find(e=>e.textContent.trim()===' +
          JSON.stringify(text) +
          ')?.click()',
      );
    await navigate();
    await until('document.body.innerText.includes("UL-TEST")');
    assert.equal(
      await evaluate(
        'document.querySelector("a[href=\\"/dashboard/live-collaboration\\"]").getAttribute("aria-current")',
      ),
      'page',
    );
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
    const screenshot = await call('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      path.join(os.tmpdir(), 'ultralink-hub-desktop.png'),
      Buffer.from(screenshot.data, 'base64'),
    );
    await click('Request Live Expert');
    await until('document.body.innerText.includes("Choose a clinical case")');
    await until('document.body.innerText.includes("Ultrasound test case")');
    await evaluate(
      'Array.from(document.querySelectorAll("button")).find(e=>e.textContent.includes("Ultrasound test case"))?.click()',
    );
    await until('location.pathname.endsWith("/request-live-expert")');
    await until('!!document.getElementById("live-expertise")');
    const press = async (expression) => {
      const point = await evaluate(
        '(()=>{const e=' +
          expression +
          ';e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()',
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
    };
    await press('document.getElementById("live-expertise")');
    await until('!!document.querySelector("[role=option]")');
    await press(
      'Array.from(document.querySelectorAll("[role=option]")).find(e=>e.textContent==="Abdominal Imaging")',
    );
    await click('Find Available Experts');
    await until('document.body.innerText.includes("Dr. Test Expert")');
    await click('Request');
    await until('document.body.innerText.includes("Confirm Request")');
    await click('Send Request');
    await until('document.body.innerText.includes("Request sent")');
    await navigate();
    await click('Schedule Collaboration');
    await until('document.body.innerText.includes("Ultrasound test case")');
    await evaluate(
      'Array.from(document.querySelectorAll("button")).find(e=>e.textContent.includes("Ultrasound test case"))?.click()',
    );
    await until('location.pathname.endsWith("/schedule-collaboration")');
    await until('document.body.innerText.includes("Use an assigned expert")');
    await click('Continue');
    await until('document.body.innerText.includes("Available times (WAT)")');
    await until(
      'Array.from(document.querySelectorAll("fieldset")).some(e=>e.textContent.includes("Available times") && e.querySelector("button:not(:disabled)"))',
    );
    await evaluate(
      'Array.from(document.querySelectorAll("fieldset")).find(e=>e.textContent.includes("Available times")).querySelector("button:not(:disabled)").click()',
    );
    await click('Continue');
    await until('document.body.innerText.includes("Review Collaboration")');
    await click('Request Session');
    await until('document.body.innerText.includes("Request Sent")');
    role = 'EXPERT';
    await navigate();
    await until('document.body.innerText.includes("Incoming Requests")');
    assert.equal(
      await evaluate(
        'Array.from(document.querySelectorAll("button")).some(e=>e.textContent.trim()==="Request Live Expert")',
      ),
      false,
    );
    assert.equal(
      await evaluate(
        'Array.from(document.querySelectorAll("button")).some(e=>e.textContent.trim()==="Accept")',
      ),
      true,
    );
    await call('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true,
    });
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
    await evaluate('document.querySelector("button[aria-label=\\"Open navigation\\"]").click()');
    await until('!!document.querySelector("[role=dialog]")');
    assert.equal(
      await evaluate(
        '!!document.querySelector("[role=dialog] a[href=\\"/dashboard/live-collaboration\\"]")',
      ),
      true,
    );
    await call('Input.dispatchKeyEvent', {
      type: 'keyDown',
      key: 'Escape',
      code: 'Escape',
      windowsVirtualKeyCode: 27,
    });
    await until('!document.querySelector("[role=dialog]")');
    const mobile = await call('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      path.join(os.tmpdir(), 'ultralink-hub-mobile.png'),
      Buffer.from(mobile.data, 'base64'),
    );
    role = 'OWNER';
    failUpcoming = true;
    await navigate();
    await until('document.body.innerText.includes("Unable to load collaborations")');
    assert.equal(
      await evaluate('document.body.innerText.includes("UL-TEST")'),
      true,
      'Other sections survive a failed request',
    );
    failUpcoming = false;
    empty = true;
    await navigate();
    await until('document.body.innerText.includes("No active collaborations")');
    assert.equal(
      calls.some((request) => /\/media\/token|\/join$/.test(request.path)),
      false,
      'Viewing the hub never starts media or joins a session',
    );
    console.log(
      'Passed hub browser checks: desktop/mobile layout, active navigation, case-picker routing, live-request submission, scheduling submission, expert actions, mobile keyboard navigation, empty/error states and no automatic media connection.',
    );
  } finally {
    if (call && ws?.readyState === WebSocket.OPEN) await call('Browser.close').catch(() => {});
    ws?.close();
    chrome?.kill();
    await pause(500);
    assert.equal(path.dirname(profile), path.resolve(os.tmpdir()));
    assert.ok(path.basename(profile).startsWith('ultralink-hub-test-'));
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
