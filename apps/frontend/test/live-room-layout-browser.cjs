// Run against a local frontend build. Every application API response is intercepted with synthetic fixtures.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const origin = process.env.ROOM_TEST_URL || 'http://127.0.0.1:3105';
if (!['localhost', '127.0.0.1'].includes(new URL(origin).hostname)) throw Error('Local frontend only.');
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ultralink-room-layout-test-'));
const workspaceId = '11111111-1111-4111-8111-111111111111', caseId = '22222222-2222-4222-8222-222222222222';
let chrome, ws, call, role = 'OPERATOR', calls = [];
const user = () => ({ id: 'test-user', firstName: 'Test', lastName: role, email: 'test@example.invalid', role: 'USER', emailVerified: true });
const membership = () => ({ workspace: { id: workspaceId, ownerId: role === 'OWNER' ? 'test-user' : 'other', name: 'Test Diagnostic Centre', slug: 'test' }, member: { id: 'test-member', userId: 'test-user', workspaceId, role } });
function fixture(url) {
  const p = url.pathname;
  if (p.endsWith('/auth/refresh')) return { accessToken: 'synthetic-test-token' };
  if (p.endsWith('/auth/me')) return user();
  if (p.endsWith('/workspaces/me')) return membership();
  if (p.endsWith('/workspaces/all')) return [membership()];
  if (p.endsWith('/profile')) return { ...user(), profileCompleted: true };
  if (p.includes('notifications')) return [];
  if (p.endsWith('/live-sessions/test-session')) return {id:'test-session',caseId,title:'Synthetic abdominal ultrasound session',reference:'UL-TEST',patientReference:'TEST-PATIENT',priority:'HIGH',status:'ACTIVE',startedAt:new Date(Date.now()-60000).toISOString(),endedAt:null,participants:[{id:'operator',userId:role==='OPERATOR'?'test-user':'other-user',name:'Test Operator',role:'HOST',online:true,joinedAt:new Date().toISOString()},{id:'expert',userId:role==='EXPERT'?'test-user':'other-expert',name:'Test Expert',role:'EXPERT',online:true,joinedAt:new Date().toISOString()}]};
  if (p.endsWith('/messages') || p.endsWith('/captures')) return [];
  if (p.endsWith('/media/phone')) return {paired:false};
  if (p.endsWith('/cases')) return { items: [{ id: caseId, title: 'Ultrasound test case', reference: 'UL-TEST', status: 'OPEN' }], total: 1, page: 1, pageSize: 10 };
  return {};
}
async function run() {
  try {
    chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
    let port;
    for (let i = 0; i < 100; i++) { try { port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; break; } catch { await pause(100); } }
    assert.ok(port);
    const pages = await (await fetch('http://127.0.0.1:' + port + '/json')).json();
    ws = new WebSocket(pages.find(p => p.type === 'page').webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
    let sequence = 0; const pending = new Map();
    call = (method, params = {}) => new Promise((resolve, reject) => { const id = ++sequence, timer = setTimeout(() => { pending.delete(id); reject(Error('Timed out: ' + method)); }, 45000); pending.set(id, { resolve, reject, timer }); ws.send(JSON.stringify({ id, method, params })); });
    ws.onmessage = async event => {
      const data = JSON.parse(event.data);
      if (data.id && pending.has(data.id)) { const entry = pending.get(data.id); pending.delete(data.id); clearTimeout(entry.timer); data.error ? entry.reject(Error(data.error.message)) : entry.resolve(data.result); }
      if (data.method === 'Fetch.requestPaused') {
        const { requestId, request } = data.params, url = new URL(request.url);
        if (!/\/(auth|workspaces|profile|notifications)(\/|$)/.test(url.pathname)) return void call('Fetch.continueRequest', { requestId });
        calls.push({ path: url.pathname, method: request.method });
        const error = false;
        await call('Fetch.fulfillRequest', { requestId, responseCode: request.method === 'OPTIONS' ? 204 : error ? 500 : 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: origin }, { name: 'Access-Control-Allow-Credentials', value: 'true' }, { name: 'Access-Control-Allow-Headers', value: 'Authorization,Content-Type,Accept' }, { name: 'Access-Control-Allow-Methods', value: 'GET,POST,OPTIONS' }], body: request.method === 'OPTIONS' ? '' : Buffer.from(JSON.stringify(error ? { message: 'Test failure' } : fixture(url))).toString('base64') });
      }
    };
    await call('Page.enable'); await call('Network.enable');
    await call('Page.addScriptToEvaluateOnNewDocument', { source: 'localStorage.setItem("theme", "light")' });
    await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
    await call('Network.setBlockedURLs', { urls: ['*socket.io*'] });
    await call('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
    await call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1050, deviceScaleFactor: 1, mobile: false });
    const evaluate = async expression => { const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text); return result.result.value; };
    const until = async expression => { for (let i = 0; i < 150; i++) { try { if (await evaluate(expression)) return; } catch {} await pause(200); } throw Error('Browser condition timed out: ' + expression); };
    const navigate = async () => { await call('Page.navigate', { url: origin + '/dashboard/live-sessions/test-session' }); await pause(500); await until('!!document.querySelector("[data-workspace-role]")'); };
    const click = text => evaluate('Array.from(document.querySelectorAll("button,a")).find(e=>e.textContent.trim()===' + JSON.stringify(text) + ')?.click()');
    const selectTab=async label=>{const point=await evaluate('(()=>{const e=Array.from(document.querySelectorAll("[role=tab]")).find(e=>e.textContent==='+JSON.stringify(label)+');const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()');await call('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});await call('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1});};
    await navigate();
    assert.equal(await evaluate('document.querySelector("[data-workspace-role]").dataset.workspaceRole'),'operator');
    assert.equal(await evaluate('document.body.innerText.includes("Prepare for Live Session")'),true);
    assert.equal(await evaluate('document.body.innerText.includes("Session Info")'),true);
    assert.equal(await evaluate('document.querySelector("[role=tab][data-state=active]").textContent'),'Participants (2)');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true);
    const panels=await evaluate('Array.from(document.querySelector("[data-workspace-role]").children).map(e=>({x:e.getBoundingClientRect().x,width:e.getBoundingClientRect().width}))');
    assert.ok(panels[0].x < panels[1].x && panels[1].x < panels[2].x,'Operator setup, feed and session panels form separate desktop columns');
    const lightHeader=await evaluate('getComputedStyle(document.querySelector("header")).backgroundColor');
    const screenshot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(os.tmpdir(),'ultralink-operator-layout.png'),Buffer.from(screenshot.data,'base64'));
    await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,'Operator layout fits a mobile viewport');
    await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1050,deviceScaleFactor:1,mobile:false});
    role='EXPERT';await navigate();
    assert.equal(await evaluate('document.querySelector("[data-workspace-role]").dataset.workspaceRole'),'expert');
    assert.equal(await evaluate('document.querySelector("[role=tab][data-state=active]").textContent'),'Measurements');
    assert.equal(await evaluate('document.body.innerText.includes("Save Image")'),true);
    assert.equal(await evaluate('document.body.innerText.includes("Quick Labels")'),true);
    assert.notEqual(await evaluate('getComputedStyle(document.querySelector("header")).backgroundColor'),lightHeader,'Expert header uses the clinical console surface');
    await evaluate('window.captureDraftNode=document.getElementById("capture-note");true');
    await selectTab('Chat');
    await until('Array.from(document.querySelectorAll("textarea")).some(e=>e.getAttribute("aria-label")==="Session message")');
    assert.equal(await evaluate('Array.from(document.querySelectorAll("textarea")).find(e=>e.getAttribute("aria-label")==="Session message").disabled'),true,'Messages remain disabled before joining');
    await selectTab('Participants (2)');
    assert.equal(await evaluate('document.body.innerText.includes("Test Expert (You)")'),true);
    await selectTab('Measurements');
    assert.equal(await evaluate('document.getElementById("capture-note") === window.captureDraftNode'),true,'Capture editor remains mounted when changing tabs');
    const expert=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(os.tmpdir(),'ultralink-expert-layout.png'),Buffer.from(expert.data,'base64'));
    for(const width of [768,390]) {
      await call('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});
      assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,'Expert layout fits '+width+'px');
    }
    await evaluate('document.documentElement.classList.add("dark")');
    assert.equal(await evaluate('getComputedStyle(document.querySelector("header")).backgroundColor !== "rgba(0, 0, 0, 0)"'),true);
    const mobile=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(os.tmpdir(),'ultralink-expert-mobile.png'),Buffer.from(mobile.data,'base64'));
    assert.equal(calls.some(request=>/\/media\/token|\/join$/.test(request.path)),false,'Previewing either role never starts media automatically');
    console.log('Passed room layout browser checks: operator/expert structure, default tabs, clinical surfaces, frame capture tools, disabled pre-join messages, responsive widths and no automatic media connection.');
  } finally {
    if (call && ws?.readyState === WebSocket.OPEN) await call('Browser.close').catch(() => {});
    ws?.close(); chrome?.kill(); if(chrome?.exitCode===null) await Promise.race([new Promise(resolve=>chrome.once('exit',resolve)),pause(5000)]); await pause(500);
    assert.equal(path.dirname(profile), path.resolve(os.tmpdir())); assert.ok(path.basename(profile).startsWith('ultralink-room-layout-test-'));
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 });
  }
}
run().catch(error => { console.error(error.message); process.exitCode = 1; });
