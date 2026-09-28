/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS browser harness. */
// Local platform regression: all administrative API reads use isolated synthetic fixtures.
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const { spawn } = require('node:child_process');
const origin = process.env.DASHBOARD_TEST_URL || 'http://127.0.0.1:3105';
if (!['localhost', '127.0.0.1'].includes(new URL(origin).hostname))
  throw Error('Local frontend only');
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ultralink-admin-test-'));
let chrome,
  ws,
  call,
  role = 'SUPER_ADMIN',
  failHealth = false,
  empty = false,
  calls = [];
const id = '11111111-1111-4111-8111-111111111111';
const user = () => ({
  id: 'admin-user',
  firstName: 'Platform',
  lastName: 'Administrator',
  email: 'admin@example.invalid',
  role,
  emailVerified: true,
});
function fixture(url) {
  const p = url.pathname,
    now = new Date().toISOString();
  if (p.endsWith('/auth/refresh')) return { accessToken: 'synthetic-token' };
  if (p.endsWith('/auth/me')) return user();
  if (p.endsWith('/workspaces/me'))
    return role === 'SUPER_ADMIN'
      ? null
      : {
          workspace: { id, name: 'Ordinary workspace', ownerId: 'other', slug: 'ordinary' },
          member: { id: 'member', userId: 'admin-user', role: 'EXPERT' },
        };
  if (p.endsWith('/workspaces/all')) return [];
  if (p.endsWith('/profile')) return { ...user(), profileCompleted: role !== 'SUPER_ADMIN' };
  if (p.includes('/notifications')) return [];
  const workspace = {
    id,
    name: 'Fixture Facility',
    createdAt: now,
    members: 15,
    cases: 32,
    activeSessions: 2,
  };
  const event = {
    id: 'event',
    action: url.searchParams.get('action') || 'LOGIN_SUCCESS',
    createdAt: now,
    actor: 'Test Administrator',
  };
  if (p.endsWith('/admin/dashboard')) {
    const seven = url.searchParams.get('range') === '7';
    return {
      generatedAt: now,
      range: { from: seven ? '2026-09-22' : '2026-08-30', to: '2026-09-28', timezone: 'UTC' },
      metrics: {
        totalWorkspaces: empty ? 0 : 4,
        newWorkspaces: empty ? 0 : 2,
        totalUsers: empty ? 0 : 10,
        newUsers: empty ? 0 : 3,
        totalCases: empty ? 0 : 32,
        casesInPeriod: empty ? 0 : 16,
        liveCollaborations: empty ? 0 : 2,
        scheduledCollaborations: empty ? 0 : 3,
        activeCollaborations: empty ? 0 : 5,
      },
      activity: Array.from({ length: seven ? 7 : 30 }, (_, i) => ({
        date: new Date(Date.UTC(2026, 8, 28 - i)).toISOString().slice(0, 10),
        cases: empty ? 0 : i % 4,
        collaborations: empty ? 0 : i % 3,
        users: empty ? 0 : i % 2,
        workspaces: empty ? 0 : i % 2,
      })).reverse(),
      modalityDistribution: empty
        ? []
        : [
            { label: 'ULTRASOUND', count: 20 },
            { label: 'XRAY', count: 12 },
          ],
      recentWorkspaces: empty ? [] : [workspace],
      recentActivity: empty ? [] : [event],
      membershipRoleDistribution: empty
        ? []
        : [
            { label: 'EXPERT', count: 12 },
            { label: 'OPERATOR', count: 10 },
          ],
      topWorkspaces: empty ? [] : [{ id, name: workspace.name, count: 32 }],
    };
  }
  if (p.endsWith('/admin/system-health'))
    return {
      checkedAt: now,
      checks: [
        { name: 'API Server', status: 'Responding' },
        { name: 'Database', status: 'Reachable', latencyMs: 2 },
        { name: 'LiveKit Cloud', status: 'Not configured' },
        { name: 'Socket.IO gateway', status: 'Initialized' },
        { name: 'Storage', status: 'Memory fallback' },
      ],
    };
  if (p.endsWith('/admin/workspaces/' + id))
    return {
      ...workspace,
      owner: { firstName: 'Test', lastName: 'Owner', email: 'owner@example.invalid' },
      collaborations: 8,
      roles: [
        { role: 'OWNER', count: 1 },
        { role: 'EXPERT', count: 14 },
      ],
    };
  if (p.endsWith('/admin/workspaces'))
    return { items: [workspace], total: 1, page: 1, pageSize: 20 };
  if (p.endsWith('/admin/audit-logs')) return { items: [event], total: 1, page: 1, pageSize: 20 };
  if (p.endsWith('/users'))
    return {
      data: [
        {
          id: 'expert-user',
          firstName: 'Fixture',
          lastName: 'Expert',
          email: 'expert@example.invalid',
          emailVerified: true,
          createdAt: now,
          role: 'USER',
          _count: { workspaceMemberships: 2 },
        },
      ],
      meta: { total: 1, page: 1, limit: 20 },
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
        if (
          url.pathname === '/profile/setup' ||
          ((url.pathname.startsWith('/admin') || url.pathname === '/users') &&
            !request.headers['Authorization'] &&
            !request.headers['authorization']) ||
          !/\/(auth|workspaces|profile|notifications|admin|users)(\/|$)/.test(url.pathname)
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
        const error = failHealth && url.pathname.endsWith('/admin/system-health');
        if (/dashboard\/(manager|operator)$/.test(url.pathname)) await pause(400);
        await call('Fetch.fulfillRequest', {
          requestId,
          responseCode: request.method === 'OPTIONS' ? 204 : error ? 503 : 200,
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
      width: 1536,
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

    const click = async (text) => {
      const selector =
        'Array.from(document.querySelectorAll("button,a,summary")).find(e=>e.textContent.trim() === ' +
        JSON.stringify(text) +
        ' && !e.disabled)';
      await until('Boolean(' + selector + ')');
      await evaluate(selector + '?.click()');
    };
    const navigate = async (route = '/dashboard') => {
      await call('Page.navigate', { url: origin + route });
      await until(
        'document.body.innerText.includes("Super Administrator") || document.body.innerText.includes("Platform access required") || document.body.innerText.includes("User Directory") || document.body.innerText.includes("Workspace Administration") || document.body.innerText.includes("Recorded Events")',
      );
    };
    const shot = async (label) => {
      await evaluate('document.querySelector("main").scrollTop=0');
      await pause(800);
      assert.equal(
        await evaluate(
          'document.querySelector("main").scrollWidth <= document.querySelector("main").clientWidth',
        ),
        true,
      );
      fs.writeFileSync(
        path.join(os.tmpdir(), 'ultralink-admin-' + label + '.png'),
        Buffer.from((await call('Page.captureScreenshot', { format: 'png' })).data, 'base64'),
      );
    };
    await navigate();
    await until(
      'document.body.innerText.includes("Fixture Facility") && document.body.innerText.includes("Reachable")',
    );
    assert.equal(
      calls.some((r) => r.path.endsWith('/workspaces/me') || r.path.endsWith('/workspaces/all')),
      false,
    );
    assert.equal(
      await evaluate('document.querySelector("aside").innerText.includes("Clinical Cases")'),
      false,
    );
    assert.equal(
      await evaluate(
        'document.querySelector("aside").innerText.includes("Platform administration")',
      ),
      true,
    );
    assert.equal(
      await evaluate('document.body.innerText.includes("Workspace Memberships by Role")'),
      true,
    );
    assert.equal(
      calls.some((r) => r.path.includes('/media/') || r.path.endsWith('/join')),
      false,
    );
    await shot('desktop');
    const choose = async (label, value) =>
      evaluate(
        '(()=>{const e=document.querySelector(' +
          JSON.stringify('select[aria-label="' + label + '"]') +
          ');e.value=' +
          JSON.stringify(value) +
          ';e.dispatchEvent(new Event("change",{bubbles:true}));})()',
      );
    await choose('Activity period', '7');
    await until('document.body.innerText.includes("2026-09-22 to 2026-09-28")');
    assert.ok(
      calls.some((r) => r.path.endsWith('/admin/dashboard') && r.search.includes('range=7')),
    );
    await click('collaborations');
    assert.equal(
      await evaluate(
        'document.querySelector("svg[role=img]").getAttribute("aria-label").startsWith("collaborations")',
      ),
      true,
    );
    await click('View daily values');
    assert.equal(await evaluate('document.querySelector("details").open'), true);
    await click('Fixture Facility');
    await until('document.body.innerText.includes("Workspace Administration")');
    assert.equal(await evaluate('document.body.innerText.includes("Owner: Test Owner")'), true);
    await click('Experts');
    await until(
      'document.body.innerText.includes("User Directory") && document.body.innerText.includes("Fixture Expert")',
    );
    assert.ok(
      calls.some((r) => r.path.endsWith('/users') && r.search.includes('membershipRole=EXPERT')),
    );
    await click('Audit Logs');
    await until('document.body.innerText.includes("Recorded Events")');
    await choose('Audit event type', 'LOGIN_FAILED');
    await until('document.body.innerText.includes("Login failed")');
    assert.ok(
      calls.some(
        (r) => r.path.endsWith('/admin/audit-logs') && r.search.includes('action=LOGIN_FAILED'),
      ),
    );
    failHealth = true;
    await navigate();
    await until('document.body.innerText.includes("This section couldn")');
    assert.equal(await evaluate('document.body.innerText.includes("Fixture Facility")'), true);
    failHealth = false;
    await click('Try again');
    await until('document.body.innerText.includes("Reachable")');
    await call('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true,
    });
    await shot('mobile');
    empty = true;
    await navigate();
    await until('document.body.innerText.includes("No clinical case data available.")');
    assert.equal(
      await evaluate('document.body.innerText.includes("No recent platform activity.")'),
      true,
    );
    role = 'USER';
    empty = false;
    await navigate('/admin');
    await until('document.body.innerText.includes("Platform access required")');
    const before = calls.filter((r) => r.path.startsWith('/admin/')).length;
    await pause(500);
    assert.equal(calls.filter((r) => r.path.startsWith('/admin/')).length, before);
    console.log(
      'Passed platform browser checks: admin without workspace/profile onboarding, platform navigation, real query parameters, chart series, safe workspace detail, membership directories, audit filters, health retry, empty states, responsive sizing, ordinary-user gate, no automatic media.',
    );
  } finally {
    if (call && ws?.readyState === WebSocket.OPEN) await call('Browser.close').catch(() => {});
    ws?.close();
    chrome?.kill();
    await pause(500);
    assert.equal(path.dirname(profile), path.resolve(os.tmpdir()));
    assert.ok(path.basename(profile).startsWith('ultralink-admin-test-'));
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
