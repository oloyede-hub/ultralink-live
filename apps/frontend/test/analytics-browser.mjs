// Run against a local frontend build. Every application API response is intercepted with synthetic fixtures.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
const origin = process.env.ANALYTICS_TEST_URL || 'http://127.0.0.1:3105';
if (!['localhost', '127.0.0.1'].includes(new URL(origin).hostname))
  throw Error('Local frontend only.');
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ultralink-analytics-test-'));
const workspaceId = '11111111-1111-4111-8111-111111111111',
  caseId = '22222222-2222-4222-8222-222222222222';
let chrome,
  ws,
  call,
  role = 'OWNER',
  failUpcoming = false,
  empty = false,
  calls = [],
  dark = false;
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
  if (p.endsWith('/analytics')) {
    const reportRole = p.includes('33333333-3333-4333-8333-333333333333') ? 'EXPERT' : role;
    const personal = reportRole === 'EXPERT' || reportRole === 'OPERATOR';
    const keys = [
      'consultations',
      'completed',
      personal ? (reportRole === 'EXPERT' ? 'duration' : 'casesCreated') : 'experts',
      'averageDuration',
    ];
    const labels = [
      'Total consultations',
      'Completed consultations',
      personal
        ? reportRole === 'EXPERT'
          ? 'Consultation time'
          : 'Cases created'
        : 'Unique experts',
      'Avg. session duration',
    ];
    const values = [156, 89, personal ? 42 : 8, 28];
    const series = Array.from({ length: 30 }, (_, i) => ({
      date: `2026-04-${String(i + 1).padStart(2, '0')}`,
      consultations: empty ? 0 : 3 + (i % 7),
      completed: empty ? 0 : 2 + (i % 3),
      experts: empty ? 0 : i % 4,
      duration: empty ? 0 : 50 + i,
      averageDuration: empty ? 0 : 20 + (i % 8),
      casesCreated: empty ? 0 : i % 4,
      casesAssigned: empty ? 0 : i % 3,
      casesCompleted: empty ? 0 : i % 2,
    }));
    const person = {
      id: 'test-person',
      name: 'Test Expert',
      consultations: 42,
      completed: 28,
      minutes: 280,
      cases: 12,
      lastActivity: '2026-04-30T12:00:00Z',
    };
    return {
      scope: personal ? 'personal' : 'workspace',
      role: reportRole,
      from: '2026-04-01',
      to: '2026-04-30',
      timezone: 'UTC',
      granularity: 'daily',
      metrics: keys.map((key, i) => ({
        key,
        label: labels[i],
        value: empty ? 0 : values[i],
        previous: 0,
        change: null,
        unit: key === 'duration' || key === 'averageDuration' ? 'minutes' : 'count',
        definition: 'Synthetic browser fixture only',
        seriesKey: key,
      })),
      series,
      statuses: [
        { status: 'WAITING', count: empty ? 0 : 9 },
        { status: 'ACTIVE', count: empty ? 0 : 58 },
        { status: 'ENDED', count: empty ? 0 : 89 },
      ],
      cases: {
        created: empty ? 0 : 42,
        assigned: empty ? 0 : 32,
        completed: empty ? 0 : 21,
        active: empty ? 0 : 12,
        awaiting: empty ? 0 : 4,
      },
      experts: {
        items: empty || reportRole === 'OPERATOR' ? [] : [person],
        total: empty ? 0 : personal ? 1 : 11,
      },
      operators: {
        items:
          empty || reportRole === 'EXPERT'
            ? []
            : [{ ...person, id: 'test-operator', name: 'Test Operator' }],
        total: empty ? 0 : personal ? 1 : 11,
      },
      page: Number(url.searchParams.get('page') || 1),
      pageSize: 10,
      recent: empty
        ? []
        : [
            {
              id: 'recorded-case',
              kind: 'Case created',
              at: '2026-04-30T12:00:00Z',
              caseId,
              reference: 'UL-TEST',
              href: `/dashboard/cases/${caseId}?workspaceId=${workspaceId}`,
            },
          ],
      upcoming: { count: 0, nextAt: null },
      durationCoverage: { measured: empty ? 0 : 89, excluded: 0 },
    };
  }
  if (p.endsWith('/auth/refresh')) return { accessToken: 'synthetic-test-token' };
  if (p.endsWith('/auth/me')) return user();
  if (p.endsWith('/workspaces/me')) return membership();
  if (p.endsWith('/workspaces/all'))
    return [
      membership(),
      {
        workspace: {
          id: '33333333-3333-4333-8333-333333333333',
          name: 'Second workspace',
          slug: 'second',
          ownerId: 'other',
        },
        member: {
          id: 'second-member',
          userId: 'test-user',
          workspaceId: '33333333-3333-4333-8333-333333333333',
          role: 'EXPERT',
        },
      },
    ];
  if (p.endsWith('/profile')) return { ...user(), profileCompleted: true, darkMode: dark };
  if (p.includes('notifications')) return [];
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
        calls.push({ path: url.pathname, method: request.method, search: url.search });
        const error = failUpcoming && url.pathname.endsWith('/analytics');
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
      await call('Page.navigate', { url: origin + '/analytics' });
      await until('document.querySelector("h1")?.textContent === "Analytics"');
    };
    const click = (text) =>
      evaluate(
        'Array.from(document.querySelectorAll("button,a")).find(e=>e.textContent.trim().startsWith(' +
          JSON.stringify(text) +
          '))?.click()',
      );
    await navigate();
    await until('document.body.innerText.includes("Consultation activity")');
    assert.ok(await evaluate('document.querySelectorAll(".recharts-surface").length >= 7'));
    for (const width of [1536, 1280, 1024, 768, 390, 320]) {
      await call('Emulation.setDeviceMetricsOverride', {
        width,
        height: 1024,
        deviceScaleFactor: 1,
        mobile: width < 768,
      });
      await pause(300);
      assert.equal(
        await evaluate(
          'document.documentElement.scrollWidth <= document.documentElement.clientWidth',
        ),
        true,
        `Overflow at ${width}px`,
      );
      assert.equal(
        await evaluate(
          'Array.from(document.querySelectorAll(".recharts-responsive-container")).every(e=>e.getBoundingClientRect().width>0)',
        ),
        true,
      );
    }
    await call('Emulation.setDeviceMetricsOverride', {
      width: 1536,
      height: 1100,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await pause(250);
    fs.writeFileSync(
      path.join(os.tmpdir(), 'ultralink-analytics-light.png'),
      Buffer.from((await call('Page.captureScreenshot', { format: 'png' })).data, 'base64'),
    );
    await evaluate(
      `document.querySelector('select[aria-label="Analytics date range"]').value='7';document.querySelector('select[aria-label="Analytics date range"]').dispatchEvent(new Event('change',{bubbles:true}))`,
    );
    await until('document.body.innerText.includes("Consultation activity")');
    assert.ok(
      calls.some(
        (c) => c.path.endsWith('/analytics') && new URLSearchParams(c.search).get('range') === '7',
      ),
    );
    await click('Next');
    await until('document.body.innerText.includes("Page 2")');
    assert.ok(
      calls.some(
        (c) => c.path.endsWith('/analytics') && new URLSearchParams(c.search).get('page') === '2',
      ),
    );
    await evaluate(
      `document.querySelector('select[aria-label="Analytics date range"]').value='custom';document.querySelector('select[aria-label="Analytics date range"]').dispatchEvent(new Event('change',{bubbles:true}))`,
    );
    await until('document.querySelectorAll("input[type=date]").length === 2');
    const dates = (from, to) =>
      evaluate(
        `(() => {const inputs=document.querySelectorAll('input[type=date]');const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;[${JSON.stringify(from)},${JSON.stringify(to)}].forEach((value,i)=>{setter.call(inputs[i],value);inputs[i].dispatchEvent(new Event('input',{bubbles:true}));inputs[i].dispatchEvent(new Event('change',{bubbles:true}));})})()`,
      );
    await dates('2026-04-30', '2026-04-01');
    await click('Apply');
    await until('document.body.innerText.includes("Choose a valid range")');
    await dates('2026-04-01', '2026-04-30');
    await click('Apply');
    await until('document.body.innerText.includes("Consultation activity")');
    assert.ok(
      calls.some(
        (c) =>
          c.path.endsWith('/analytics') &&
          new URLSearchParams(c.search).get('range') === 'custom' &&
          new URLSearchParams(c.search).get('from') === '2026-04-01',
      ),
    );
    const switcher = await evaluate(
      `(() => {const e=Array.from(document.querySelectorAll('button')).find(e=>e.textContent.includes('Test Diagnostic Centre'));const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`,
    );
    await call('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      button: 'left',
      clickCount: 1,
      ...switcher,
    });
    await call('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      button: 'left',
      clickCount: 1,
      ...switcher,
    });
    await until('document.querySelector("[role=menu]")?.textContent.includes("Second workspace")');
    await evaluate(
      `Array.from(document.querySelectorAll('[role=menuitem]')).find(e=>e.textContent.includes('Second workspace')).click()`,
    );
    await until(
      'document.body.innerText.includes("Your activity") && document.body.innerText.includes("Consultation activity")',
    );
    assert.equal(await evaluate('document.body.innerText.includes("Unique experts")'), false);
    assert.ok(calls.some((c) => c.path.includes('33333333-3333-4333-8333-333333333333/analytics')));
    dark = true;
    await call('Page.addScriptToEvaluateOnNewDocument', {
      source: 'localStorage.setItem("theme","dark")',
    });
    await navigate();
    await until(
      'document.documentElement.classList.contains("dark") && document.body.innerText.includes("Consultation activity")',
    );
    assert.equal(
      await evaluate(
        'getComputedStyle(document.documentElement).getPropertyValue("--background").trim()',
      ),
      '#0b1220',
    );
    fs.writeFileSync(
      path.join(os.tmpdir(), 'ultralink-analytics-dark.png'),
      Buffer.from((await call('Page.captureScreenshot', { format: 'png' })).data, 'base64'),
    );
    await call('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true,
    });
    await pause(250);
    fs.writeFileSync(
      path.join(os.tmpdir(), 'ultralink-analytics-mobile.png'),
      Buffer.from((await call('Page.captureScreenshot', { format: 'png' })).data, 'base64'),
    );
    failUpcoming = true;
    await navigate();
    await until('document.body.innerText.includes("Analytics could not be loaded")');
    failUpcoming = false;
    await click('Retry');
    await until('document.body.innerText.includes("Consultation activity")');
    empty = true;
    await navigate();
    await until('document.body.innerText.includes("No recorded activity in this period")');
    assert.equal(await evaluate('document.body.innerText.includes("NaN")'), false);
    empty = false;
    for (const memberRole of ['MANAGER', 'EXPERT', 'OPERATOR']) {
      role = memberRole;
      await navigate();
      await until('document.body.innerText.includes("Consultation activity")');
      if (memberRole !== 'MANAGER') {
        assert.equal(await evaluate('document.body.innerText.includes("Unique experts")'), false);
        assert.equal(
          await evaluate(
            'document.body.innerText.includes(' +
              JSON.stringify(
                memberRole === 'EXPERT' ? 'Operator workload' : 'Expert participation',
              ) +
              ')',
          ),
          false,
        );
      }
    }
    assert.equal(
      calls.some((c) => c.path.includes('/media/token') || c.path.endsWith('/join')),
      false,
    );
    console.log(
      'Passed analytics browser checks: Recharts, six responsive widths, light/dark palette, date/custom filters, workspace switch, pagination, failure/retry, empty states, owner/manager/expert/operator views. Synthetic fixtures only.',
    );
  } finally {
    if (call && ws?.readyState === WebSocket.OPEN) await call('Browser.close').catch(() => {});
    ws?.close();
    chrome?.kill();
    await pause(500);
    assert.equal(path.dirname(profile), path.resolve(os.tmpdir()));
    assert.ok(path.basename(profile).startsWith('ultralink-analytics-test-'));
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
