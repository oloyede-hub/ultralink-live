// Local browser checks with synthetic API fixtures only; no real accounts or records.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
const origin = process.env.PROFILE_TEST_URL || 'http://127.0.0.1:3105';
if (!['localhost', '127.0.0.1'].includes(new URL(origin).hostname))
  throw Error('Local frontend only');
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ultralink-profile-test-'));
let chrome,
  ws,
  call,
  calls = [],
  failProfile = false,
  dark = false;
const user = {
  id: 'test-user',
  firstName: 'Test',
  lastName: 'Clinician',
  email: 'test@example.invalid',
  role: 'USER',
  emailVerified: true,
};
const membership = {
  workspace: {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Test Diagnostic Centre',
    slug: 'test',
    ownerId: 'test-user',
  },
  member: { id: 'test-member', role: 'OWNER' },
};
const second = {
  workspace: {
    id: '33333333-3333-4333-8333-333333333333',
    name: 'Second workspace',
    slug: 'second',
    ownerId: 'other',
  },
  member: { id: 'second-member', role: 'EXPERT' },
};
let account = {
  ...user,
  profileCompleted: true,
  darkMode: false,
  avatarUrl: null,
  professionalTitle: 'Radiographer',
  profession: 'Medical imaging',
  specialty: 'Ultrasound',
  licenseNumber: null,
  registrationAuthority: null,
  yearsExperience: null,
  hospital: null,
  department: null,
  country: 'Nigeria',
  timezone: 'Africa/Lagos',
  bio: null,
  phoneNumber: null,
  location: null,
  hasPassword: true,
  emailNotifications: true,
  desktopNotifications: false,
  createdAt: '2026-01-01T10:00:00Z',
  lastLoginAt: '2026-10-10T08:00:00Z',
};
let sessions = [
  {
    id: 'current',
    current: true,
    userAgent: 'Synthetic current browser',
    lastUsedAt: '2026-10-10T08:00:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    current: false,
    userAgent: 'Synthetic second browser',
    lastUsedAt: '2026-10-09T08:00:00Z',
  },
];
function fixture(url, request) {
  const p = url.pathname;
  if (p.endsWith('/auth/refresh')) return { accessToken: 'synthetic-test-token' };
  if (p.endsWith('/auth/me')) return user;
  if (p.endsWith('/workspaces/me')) return membership;
  if (p.endsWith('/workspaces/all')) return [membership, second];
  if (p.endsWith('/profile/workspaces'))
    return [membership, second].map(({ workspace, member }) => ({
      ...member,
      workspace,
      joinedAt: '2026-01-01T10:00:00Z',
    }));
  if (
    p.endsWith('/profile/preferences') ||
    (p.endsWith('/profile') && request.method === 'PATCH')
  ) {
    account = { ...account, ...JSON.parse(request.postData || '{}') };
    return account;
  }
  if (p.endsWith('/profile/avatar')) {
    account.avatarUrl = request.method === 'DELETE' ? null : origin + '/core/screen.png';
    return account;
  }
  if (p.endsWith('/profile')) return { ...account, darkMode: dark || account.darkMode };
  if (p.endsWith('/sessions')) return sessions;
  if (p.includes('/sessions/')) {
    sessions = sessions.filter((s) => !p.endsWith(s.id));
    return { message: 'Session revoked' };
  }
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
        if (
          !['XHR', 'Fetch'].includes(data.params.resourceType) ||
          url.searchParams.has('_rsc') ||
          request.headers.RSC === '1'
        )
          return void call('Fetch.continueRequest', { requestId });
        if (!/\/(auth|workspaces|profile|notifications|sessions)(\/|$)/.test(url.pathname))
          return void call('Fetch.continueRequest', { requestId });
        calls.push({ path: url.pathname, method: request.method, search: url.search });
        const error = failProfile && url.pathname.endsWith('/profile');
        await call('Fetch.fulfillRequest', {
          requestId,
          responseCode: request.method === 'OPTIONS' ? 204 : error ? 500 : 200,
          responseHeaders: [
            { name: 'Content-Type', value: 'application/json' },
            { name: 'Access-Control-Allow-Origin', value: origin },
            { name: 'Access-Control-Allow-Credentials', value: 'true' },
            { name: 'Access-Control-Allow-Headers', value: 'Authorization,Content-Type,Accept' },
            { name: 'Access-Control-Allow-Methods', value: 'GET,POST,PATCH,DELETE,OPTIONS' },
          ],
          body:
            request.method === 'OPTIONS'
              ? ''
              : Buffer.from(
                  JSON.stringify(error ? { message: 'Test failure' } : fixture(url, request)),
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
    const navigate = async (query = '') => {
      await call('Page.navigate', { url: origin + '/profile' + query });
      await until('document.querySelector("h1")?.textContent === "Test Clinician"');
    };
    const click = async (text) => {
      const point = await evaluate(
        `(() => { const e = Array.from(document.querySelectorAll('button,a')).find(e => e.textContent.trim().startsWith(${JSON.stringify(text)})); if (!e) return null; e.scrollIntoView({ block: 'center' }); const rect = e.getBoundingClientRect(); return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }; })()`,
      );
      assert.ok(point, `Missing control: ${text}`);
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
    const fill = (id, value) =>
      evaluate(
        `(() => { const input = document.getElementById(${JSON.stringify(id)}); const setter = Object.getOwnPropertyDescriptor(input.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set; setter.call(input, ${JSON.stringify(value)}); input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); })()`,
      );
    await navigate();
    await until('document.body.innerText.includes("Personal Information")');
    assert.equal(
      await evaluate(
        'Array.from(document.querySelectorAll("section [data-slot=avatar]")).every(e => e.getBoundingClientRect().width >= 96 && e.getBoundingClientRect().height >= 96)',
      ),
      true,
      'Profile avatars have usable dimensions',
    );
    const lightScreenshot = await call('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(os.tmpdir(), 'ultralink-profile-light.png'), Buffer.from(lightScreenshot.data, 'base64'));
    for (const width of [1536, 1280, 1024, 768, 390, 320]) {
      await call('Emulation.setDeviceMetricsOverride', {
        width,
        height: 1024,
        deviceScaleFactor: 1,
        mobile: width < 768,
      });
      await pause(200);
      assert.equal(
        await evaluate(
          'document.documentElement.scrollWidth <= document.documentElement.clientWidth',
        ),
        true,
        `Overflow at ${width}px`,
      );
    }
    await call('Emulation.setDeviceMetricsOverride', {
      width: 1536,
      height: 1024,
      deviceScaleFactor: 1,
      mobile: false,
    });
    assert.equal(await evaluate('document.body.innerText.includes("Email verified")'), true);
    assert.equal(
      await evaluate('document.body.innerText.includes("Verified Professional")'),
      false,
    );
    await click('Edit Profile');
    await until('!!document.getElementById("profile-firstName")');
    await fill('profile-firstName', 'Updated');
    await fill('profile-bio', 'Synthetic profile bio');
    await click('Save changes');
    await until('document.querySelector("h1")?.textContent === "Updated Clinician"');
    assert.equal(account.bio, 'Synthetic profile bio');
    // Subsequent reloads use the updated identity too.
    user.firstName = 'Updated';
    await click('Edit Profile');
    await until('!!document.getElementById("profile-firstName")');
    await click('Cancel');
    await click('Professional Profile');
    await until('document.body.innerText.includes("Credential and identity verification")');
    await click('Edit');
    await until('!!document.getElementById("profile-yearsExperience")');
    await fill('profile-yearsExperience', '7');
    await click('Save changes');
    await until('!document.getElementById("profile-yearsExperience")');
    assert.equal(account.yearsExperience, 7);
    await click('Security');
    await until('document.body.innerText.includes("Synthetic second browser")');
    await click('Revoke');
    await until('!document.body.innerText.includes("Synthetic second browser")');
    assert.equal(sessions.length, 1);
    await fill('currentPassword', 'OldPassword123!');
    await fill('newPassword', 'NewPassword123!');
    await fill('confirmPassword', 'NewPassword123!');
    await click('Change password');
    await until('document.getElementById("currentPassword")?.value === ""');
    assert.ok(calls.some((request) => request.path.endsWith('/auth/change-password')));
    await click('Notifications');
    await until('!!document.getElementById("invitation-email")');
    await evaluate('document.getElementById("invitation-email").click()');
    await until(
      'document.getElementById("invitation-email")?.getAttribute("aria-checked") === "false"',
    );
    assert.equal(account.emailNotifications, false);
    await click('Preferences');
    await until('!!document.getElementById("profile-dark-mode")');
    await evaluate('document.getElementById("profile-dark-mode").click()');
    await until('document.documentElement.classList.contains("dark")');
    assert.equal(account.darkMode, true);
    assert.equal(
      await evaluate(
        'getComputedStyle(document.documentElement).getPropertyValue("--background").trim()',
      ),
      '#0b1220',
    );
    await click('Workspace Roles');
    await until('document.body.innerText.includes("Your role is assigned separately")');
    assert.ok(
      await evaluate('document.body.innerText.toLowerCase().includes("expert")'),
      'Actual expert membership displayed',
    );
    assert.ok(await evaluate('document.body.innerText.includes("You own this workspace")'));
    await evaluate(
      'Array.from(document.querySelectorAll("[role=tabpanel] button")).find(e=>e.textContent.includes("Second workspace"))?.click()',
    );
    await until('location.pathname === "/dashboard"');
    await evaluate("document.querySelector('a[href=\"/profile\"]').click()");
    await until('document.querySelector("h1")?.textContent === "Updated Clinician"');
    await until('document.body.innerText.includes("Expert · Second workspace")');
    await call('Page.navigate', { url: origin + '/profile?tab=workspaces' });
    await until('document.querySelector("h1")?.textContent === "Updated Clinician"');
    await until('document.body.innerText.includes("Your role is assigned separately")');
    assert.equal(
      await evaluate('document.querySelector("[role=tab][data-state=active]")?.textContent.trim()'),
      'Workspace Roles',
    );
    await call('Page.navigate', { url: origin + '/profile?tab=personal' });
    await until('document.body.innerText.includes("Profile Picture")');
    await evaluate(
      `(() => { const data = new DataTransfer(); data.items.add(new File([new Uint8Array([255,216,255,0])], 'synthetic.jpg', { type: 'image/jpeg' })); const input = document.querySelector('input[type=file]'); input.files = data.files; input.dispatchEvent(new Event('change', { bubbles: true })); })()`,
    );
    await until('document.body.innerText.includes("Preview ready")');
    await click('Save photo');
    await until('!document.body.innerText.includes("Preview ready")');
    assert.ok(account.avatarUrl);
    await click('Remove');
    await until('!document.body.innerText.includes("Remove")');
    assert.equal(account.avatarUrl, null);
    await until('!document.body.innerText.includes("Profile picture updated")');
    await evaluate('document.querySelector("main").scrollTop = 0');
    const screenshot = await call('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
    });
    fs.writeFileSync(
      path.join(os.tmpdir(), 'ultralink-profile-dark.png'),
      Buffer.from(screenshot.data, 'base64'),
    );
    console.log(
      'Passed profile browser checks: six widths, avatar dimensions, URL tabs, personal/professional edits, quick action reuse, session controls, password form, notification persistence, dark theme, workspace role switching, photo preview/upload/remove. Synthetic fixtures only.',
    );
  } finally {
    if (call && ws?.readyState === WebSocket.OPEN) await call('Browser.close').catch(() => {});
    ws?.close();
    chrome?.kill();
    await pause(500);
    assert.equal(path.dirname(profile), path.resolve(os.tmpdir()));
    assert.ok(path.basename(profile).startsWith('ultralink-profile-test-'));
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    } catch {
      console.error('Temporary Chrome profile remains at ' + profile);
    }
  }
}
run().catch((error) => {
  console.error(error.stack);
  process.exitCode = 1;
});
