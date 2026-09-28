// Run against a local frontend build. Every application API response is intercepted with synthetic fixtures.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const origin = process.env.EXPERT_TEST_URL || 'http://127.0.0.1:3105';
if (!['localhost', '127.0.0.1'].includes(new URL(origin).hostname))
  throw Error('Local frontend only.');
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ultralink-expert-test-'));
const workspaceId = '11111111-1111-4111-8111-111111111111',
  caseId = '22222222-2222-4222-8222-222222222222';
let chrome,
  ws,
  call,
  role = 'EXPERT',
  failUpcoming = false,
  empty = false,
  calls = [];
let answered = false,
  respondError = false,
  expired = false;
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
function fixture(url, request) {
  const p = url.pathname;
  if (p.endsWith('/auth/refresh')) return { accessToken: 'synthetic-test-token' };
  if (p.endsWith('/auth/me')) return user();
  if (p.endsWith('/workspaces/me')) return membership();
  const other = {
    workspace: {
      id: 'other-workspace',
      ownerId: 'another-owner',
      name: 'Other Diagnostic Centre',
      slug: 'other',
    },
    member: {
      id: 'other-member',
      userId: 'test-user',
      workspaceId: 'other-workspace',
      role: 'EXPERT',
    },
  };
  if (p.endsWith('/workspaces/all')) return [membership(), other];
  if (p.endsWith('/profile'))
    return { ...user(), professionalTitle: 'Radiologist', profileCompleted: true };
  if (p.includes('notifications')) return [];
  if (p.endsWith('/respond')) {
    if (!respondError) answered = true;
    const status = JSON.parse(request.postData || '{}').status;
    return { status, sessionId: status === 'accepted' ? 'test-session' : null };
  }
  if (p.endsWith('/collaborations/test-schedule/join')) return { sessionId: 'scheduled-session' };
  if (p.endsWith('/dashboard/expert')) {
    const otherWorkspace = p.includes('/other-workspace/');
    const w = otherWorkspace ? other.workspace : membership().workspace;
    const now = new Date().toISOString();
    const item = {
      id: caseId,
      reference: otherWorkspace ? 'UL-OTHER' : 'UL-TEST',
      examination: 'Abdominal ultrasound',
      patientReference: 'TEST-ONLY',
      workspaceName: w.name,
      priority: 'HIGH',
      status: 'REPORTING',
      assignmentStatus: 'ACCEPTED',
      assignedAt: now,
    };
    const hub = {
      id: 'test-request',
      kind: 'request',
      workspaceId: w.id,
      workspaceName: w.name,
      caseId,
      caseTitle: 'Clinical test case',
      caseReference: item.reference,
      examination: item.examination,
      priority: 'HIGH',
      status: 'PENDING',
      sessionId: null,
      startsAt: null,
      endsAt: null,
      createdAt: now,
      experts: [{ id: 'test-user', name: 'Test Expert', avatarUrl: null }],
      canJoin: false,
      canViewSession: false,
      canRespond: true,
      canReviewRequest: true,
      incoming: true,
      expertise: 'Abdominal imaging',
      requesterName: 'Test Operator',
    };
    const tab = url.searchParams.get('tab') || 'all';
    const page = Number(url.searchParams.get('page') || 1);
    const counts = empty
      ? { all: 0, new: 0, progress: 0, review: 0, completed: 0 }
      : { all: 6, new: 2, progress: 1, review: 2, completed: 1 };
    return {
      generatedAt: now,
      timezone: 'Africa/Lagos',
      presence: { status: 'ONLINE', lastSeenAt: now, currentLiveSessionId: null },
      metrics: {
        assignedCases: counts.all,
        newAssignedCases: counts.new,
        liveRequests: empty || answered ? 0 : 1,
        todaysSessions: empty ? 0 : 2,
        awaitingReview: empty ? 0 : 4,
        nextSessionAt: empty ? null : now,
      },
      incomingRequests:
        empty || answered
          ? []
          : [
              {
                ...hub,
                message: 'Need guidance reviewing the examination.',
                clinicalQuestion: 'Please advise on the clinical findings.',
                expiresAt: new Date(Date.now() + (expired ? -1000 : 300000)).toISOString(),
              },
            ],
      todaysSchedule: empty
        ? []
        : [
            {
              ...hub,
              kind: 'scheduled',
              id: 'test-schedule',
              status: 'ACCEPTED',
              canRespond: false,
              canJoin: true,
              startsAt: now,
            },
          ],
      pendingReviews: empty ? [] : [item],
      assignedCases: {
        items: empty
          ? []
          : [
              {
                ...item,
                reference: page > 1 ? 'UL-PAGE-TWO' : item.reference,
                assignmentStatus: tab === 'new' ? 'PENDING' : 'ACCEPTED',
              },
            ],
        total: counts[tab],
        page,
        pageSize: 5,
        counts,
      },
      recentCollaborations: failUpcoming
        ? null
        : empty
          ? []
          : [
              {
                ...hub,
                kind: 'session',
                id: 'completed-session',
                sessionId: 'completed-session',
                canRespond: false,
                canViewSession: true,
                status: 'ENDED',
                startsAt: now,
                endsAt: now,
              },
            ],
    };
  }
  if (p.endsWith('/cases')) return { items: [], total: 0, counts: {}, page: 1, pageSize: 10 };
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
        if (
          url.pathname === '/profile/setup' ||
          !/\/(auth|workspaces|profile|notifications)(\/|$)/.test(url.pathname)
        )
          return void call('Fetch.continueRequest', { requestId }).catch((error) => {
            if (!error.message.includes('Invalid InterceptionId')) throw error;
          });
        calls.push({
          path: url.pathname,
          method: request.method,
          search: url.search,
          body: request.postData,
        });
        const error = respondError && url.pathname.endsWith('/respond');
        if (url.pathname.endsWith('/dashboard/expert')) await pause(400);
        await call('Fetch.fulfillRequest', {
          requestId,
          responseCode: request.method === 'OPTIONS' ? 204 : error ? 409 : 200,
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
                  JSON.stringify(
                    error ? { message: 'Injected response failure' } : fixture(url, request),
                  ),
                ).toString('base64'),
        }).catch((error) => {
          if (!error.message.includes('Invalid InterceptionId')) throw error;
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
      await until('document.body.innerText.includes("My Assigned Cases")');
    };
    const click = (text) =>
      evaluate(
        'Array.from(document.querySelectorAll("button,a")).find(e=>e.textContent.trim().startsWith(' +
          JSON.stringify(text) +
          '))?.click()',
      );
    await navigate();
    await until('document.body.innerText.includes("UL-TEST")');
    assert.equal(await evaluate('document.body.innerText.includes("Invite Member")'), false);
    assert.equal(await evaluate('document.querySelector("h1").innerText.includes("Dr.")'), false);
    assert.equal(await evaluate('document.body.innerText.includes("Radiologist")'), true);
    assert.equal(await evaluate('document.body.innerText.includes("Connection offline")'), true);
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
    assert.equal(
      calls.some((r) => r.path.includes('/media/token') || r.path.endsWith('/join')),
      false,
    );
    await call('Emulation.setDeviceMetricsOverride', {
      width: 1536,
      height: 1100,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await pause(150);
    fs.writeFileSync(
      path.join(os.tmpdir(), 'ultralink-expert-desktop.png'),
      Buffer.from((await call('Page.captureScreenshot', { format: 'png' })).data, 'base64'),
    );
    await click('New (2)');
    await until('document.querySelector("[role=tabpanel]")?.innerText.includes("New assignment")');
    assert.ok(calls.some((r) => r.search.includes('tab=new')));
    await click('All (6)');
    await until('document.querySelector("[role=tabpanel]")?.innerText.includes("UL-TEST")');
    await click('Next');
    await until('document.querySelector("[role=tabpanel]")?.innerText.includes("UL-PAGE-TWO")');
    assert.ok(calls.some((r) => r.search.includes('page=2')));
    const changeWorkspace = async (label) => {
      await evaluate('document.querySelector("aside button[aria-haspopup=menu]").focus()');
      await call('Input.dispatchKeyEvent', {
        type: 'keyDown',
        key: 'Enter',
        code: 'Enter',
        windowsVirtualKeyCode: 13,
      });
      await call('Input.dispatchKeyEvent', {
        type: 'keyUp',
        key: 'Enter',
        code: 'Enter',
        windowsVirtualKeyCode: 13,
      });
      await until('Boolean(document.querySelector("[role=menu]"))');
      await evaluate(
        'Array.from(document.querySelectorAll("[role=menuitem]")).find(e=>e.textContent.includes(' +
          JSON.stringify(label) +
          '))?.click()',
      );
    };
    await changeWorkspace('Other Diagnostic Centre');
    await until('document.body.innerText.includes("UL-OTHER")');
    assert.equal(
      await evaluate(
        'document.body.innerText.includes("UL-TEST") || document.body.innerText.includes("UL-PAGE-TWO")',
      ),
      false,
    );
    await changeWorkspace('Test Diagnostic Centre');
    await until('document.body.innerText.includes("UL-TEST")');
    respondError = true;
    await click('Decline');
    await until('document.body.innerText.includes("Injected response failure")');
    assert.equal(await evaluate('document.body.innerText.includes("Accept & Join")'), true);
    respondError = false;
    await click('Decline');
    await until('document.body.innerText.includes("No incoming expert requests.")');
    assert.equal(
      calls.filter(
        (r) =>
          r.path.endsWith('/respond') &&
          r.method === 'POST' &&
          JSON.parse(r.body).status === 'declined',
      ).length,
      2,
    );
    answered = false;
    await navigate();
    await until('document.body.innerText.includes("Accept & Join")');
    await click('Accept & Join');
    await until('location.pathname.includes("/dashboard/live-sessions/test-session")');
    assert.equal(
      calls.filter(
        (r) =>
          r.path.endsWith('/respond') &&
          r.method === 'POST' &&
          JSON.parse(r.body).status === 'accepted',
      ).length,
      1,
    );
    await navigate();
    await until('document.body.innerText.includes("No incoming expert requests.")');
    await click('Join');
    await until('location.pathname.includes("/dashboard/live-sessions/scheduled-session")');
    assert.equal(
      calls.filter(
        (r) => r.path.endsWith('/collaborations/test-schedule/join') && r.method === 'POST',
      ).length,
      1,
    );
    answered = false;
    await navigate();
    await until('document.body.innerText.includes("UL-TEST")');
    await call('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true,
    });
    await pause(150);
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
    assert.equal(
      await evaluate(
        'Array.from(document.querySelectorAll("table")).every(e => !e.getBoundingClientRect().height)',
      ),
      true,
    );
    fs.writeFileSync(
      path.join(os.tmpdir(), 'ultralink-expert-mobile.png'),
      Buffer.from((await call('Page.captureScreenshot', { format: 'png' })).data, 'base64'),
    );
    expired = true;
    await navigate();
    await until('document.body.innerText.includes("No incoming expert requests.")');
    assert.equal(await evaluate('document.body.innerText.includes("Accept & Join")'), false);
    expired = false;
    failUpcoming = true;
    await navigate();
    await until('document.body.innerText.includes("This section couldn")');
    assert.equal(await evaluate('document.body.innerText.includes("UL-TEST")'), true);
    failUpcoming = false;
    await click('Try again');
    await until('!document.body.innerText.includes("This section couldn")');
    empty = true;
    await navigate();
    await until('document.body.innerText.includes("No incoming expert requests.")');
    for (const text of [
      "You're all caught up.",
      'No collaborations scheduled for today.',
      'No cases are currently assigned to you.',
      'No completed collaborations yet.',
    ])
      assert.equal(
        await evaluate('document.body.innerText.includes(' + JSON.stringify(text) + ')'),
        true,
      );
    console.log(
      'Passed expert browser checks: desktop/mobile, real action endpoints, accept/decline/conflict/join, expired requests, server tabs/pagination, workspace switching, partial failure/retry, empty states, no unsolicited media, and expert navigation.',
    );
  } finally {
    if (call && ws?.readyState === WebSocket.OPEN) await call('Browser.close').catch(() => {});
    ws?.close();
    chrome?.kill();
    await pause(500);
    assert.equal(path.dirname(profile), path.resolve(os.tmpdir()));
    assert.ok(path.basename(profile).startsWith('ultralink-expert-test-'));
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
