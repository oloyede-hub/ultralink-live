// Local browser regression. API data is synthetic and all clinical writes are intercepted.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {spawn} = require('node:child_process');
const origin = process.env.DASHBOARD_TEST_URL || 'http://127.0.0.1:3105';
if (!['localhost','127.0.0.1'].includes(new URL(origin).hostname)) throw Error('Local frontend only');
const pause = ms => new Promise(resolve=>setTimeout(resolve,ms));
const profile = fs.mkdtempSync(path.join(os.tmpdir(),'ultralink-operations-test-'));
let chrome, ws, call, failUpcoming = false, empty = false, calls = [];
const workspaceId = '11111111-1111-4111-8111-111111111111', caseId = '22222222-2222-4222-8222-222222222222';
const user = {id:'test-user',firstName:'Test',lastName:'Coordinator',email:'test@example.invalid',role:'USER',emailVerified:true};
const membership = (operator = false) => ({workspace:{id:operator?'other-workspace':workspaceId,ownerId:'another-user',name:operator?'Operator Facility':'Manager Facility',slug:operator?'operator':'manager'},member:{id:operator?'operator-member':'manager-member',userId:'test-user',workspaceId:operator?'other-workspace':workspaceId,role:operator?'OPERATOR':'MANAGER'}});
function fixture(url) {
 const p = url.pathname;
 if(p.endsWith('/auth/refresh')) return {accessToken:'synthetic-token'};
 if(p.endsWith('/auth/me')) return user;
 if(p.endsWith('/workspaces/me')) return membership();
 if(p.endsWith('/workspaces/all')) return [membership(),membership(true)];
 if(p.endsWith('/profile')) return {...user,profileCompleted:true};
 if(p.includes('notifications')) return [];
 if(p.endsWith('/collaborations/test-schedule/join')) return {sessionId:'test-session'};
 const operator = p.endsWith('/dashboard/operator');
 if(operator || p.endsWith('/dashboard/manager')) {
 const now = new Date().toISOString(), tab = url.searchParams.get('tab') || 'all', page = Number(url.searchParams.get('page') || 1);
 const item = {id:caseId,reference:page === 2?'UL-PAGE-TWO':operator?'UL-OPERATOR':'UL-MANAGER',examination:'Abdominal ultrasound',patientReference:'TEST-ONLY',clinicalQuestion:'Synthetic indication',modality:'US',operator:'Test Operator',expert:null,priority:'HIGH',status:'OPEN',createdAt:now,updatedAt:now,unassigned:!operator,awaitingExpert:operator,scheduledAt:null};
 const counts = operator?{all:6,progress:2,awaiting:2,scheduled:1,completed:1}:{all:6,unassigned:2,progress:2,awaiting:1,completed:1};
 const common = {generatedAt:now,timezone:'Africa/Lagos',cases:{items:empty?[]:Array.from({length:page===2?1:tab==='all'?5:2},(_,i)=>({...item,id:i?caseId.slice(0,-1)+i:caseId})),total:empty?0:counts[tab],page,pageSize:5,counts:empty?Object.fromEntries(Object.keys(counts).map(k=>[k,0])):counts}};
 if(operator) return {...common,metrics:{myCases:empty?0:6,inProgressCases:empty?0:2,todaysCases:empty?0:5,completedToday:empty?0:2,remainingToday:empty?0:3,awaitingExpert:empty?0:2,liveSessions:empty?0:1,scheduledSessions:empty?0:2},upcomingCollaborations:failUpcoming?null:empty?[]:[{id:'test-schedule',kind:'scheduled',workspaceId:'other-workspace',caseId,caseReference:item.reference,examination:item.examination,status:'ACCEPTED',canJoin:true,canRespond:false,startsAt:now,experts:[{id:'expert-one',name:'Test Expert'}]}],availableExperts:empty?[]:[{id:'expert-one',userId:'expert-user',name:'Test Expert',title:'Radiologist',profession:'Radiologist',specialty:'Ultrasound',online:true,avatarUrl:null}]};
 return {...common,metrics:{openCases:empty?0:6,attentionCases:empty?0:3,liveSessions:empty?0:1,scheduledSessions:empty?0:2,unassignedCases:empty?0:2},attentionCases:empty?[]:[{...item,reason:'Unassigned',since:now}],activeCollaborations:empty?[]:[{...item,sessionId:'test-session',startedAt:now,expert:'Test Expert'}],todaysSchedule:failUpcoming?null:empty?[]:[{...item,collaborationId:'test-schedule',startsAt:now,scheduleStatus:'Confirmed',expert:'Test Expert'}],teamSummary:{experts:8,operators:5,managers:2,total:15}};
 }
 if(p.endsWith('/cases')) return {items:[{id:caseId,title:'Synthetic case',reference:'UL-PICKER',status:'OPEN'}],total:1,page:1,pageSize:10,counts:{}};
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
        const error = false;
        if (/dashboard\/(manager|operator)$/.test(url.pathname)) await pause(400);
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

    const click = async (text) => { const selector = 'Array.from(document.querySelectorAll("button,a")).find(e=>e.textContent.trim().startsWith(' + JSON.stringify(text) + ') && !e.disabled)'; await until('Boolean(' + selector + ')'); await evaluate(selector + '?.click()'); };
    const navigate = async () => { await call('Page.navigate', {url:origin + '/dashboard'}); await until('document.body.innerText.includes("Recent & Unassigned Cases")'); await until('document.body.innerText.includes("UL-MANAGER")'); };
    const screenshot = async label => { await evaluate('document.querySelector("main").scrollTop = 0'); await pause(800); assert.equal(await evaluate('document.querySelector("main").scrollWidth <= document.querySelector("main").clientWidth'),true); fs.writeFileSync(path.join(os.tmpdir(),'ultralink-' + label + '.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true})).data,'base64')); };
    const switchWorkspace = async label => {
      await evaluate('document.querySelector("aside button[aria-haspopup=menu]").focus()');
      for (const type of ['keyDown','keyUp']) await call('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
      await until('Boolean(document.querySelector("[role=menu]"))');
      await evaluate('Array.from(document.querySelectorAll("[role=menuitem]")).find(e=>e.textContent.includes(' + JSON.stringify(label) + '))?.click()');
    };
    await navigate();
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true);
    assert.equal(calls.some(r=>r.path.includes('/media/token') || r.path.endsWith('/join') || r.method === 'POST' && !r.path.endsWith('/auth/refresh')),false);
    await screenshot('manager-desktop');
    await click('Unassigned (2)'); await until('document.querySelector("[role=tabpanel]")?.innerText.includes("UL-MANAGER")');
    assert.ok(calls.some(r=>r.search.includes('tab=unassigned')));
    await click('All (6)'); await until('document.querySelector("[role=tabpanel]")?.innerText.includes("UL-MANAGER")');
    await click('Next'); await until('document.body.innerText.includes("UL-PAGE-TWO")');
    await click('Assign Expert'); await until('document.body.innerText.includes("Choose a clinical case")');
    await click('Synthetic case'); await until('location.pathname.endsWith("/assign")');
    await navigate(); await click('Schedule Collaboration'); await until('document.body.innerText.includes("Choose a clinical case")');
    await click('Synthetic case'); await until('location.pathname.endsWith("/schedule-collaboration")');
    await navigate(); await click('Invite Team Member'); await until('Boolean(document.querySelector("#invitee-email"))');
    await evaluate('document.querySelector("[data-slot=dialog-close]")?.click()');
    await navigate(); failUpcoming = true; await navigate(); await until('document.body.innerText.includes("This section couldn")');
    assert.equal(await evaluate('document.body.innerText.includes("UL-MANAGER")'),true);
    failUpcoming = false; await click('Try again'); await until('!document.body.innerText.includes("This section couldn")');
    await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true}); await pause(200);
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true);
    await screenshot('manager-mobile');
    await call('Emulation.setDeviceMetricsOverride',{width:1536,height:1050,deviceScaleFactor:1,mobile:false});
    await switchWorkspace('Operator Facility'); await until('document.body.innerText.includes("UL-OPERATOR")');
    assert.equal(await evaluate('document.body.innerText.includes("UL-MANAGER") || document.body.innerText.includes("Recent & Unassigned Cases")'),false);
    assert.equal(await evaluate('document.body.innerText.includes("Invite Team Member")'),false);
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true);
    await screenshot('operator-desktop');
    await click('Request Live Expert'); await until('document.body.innerText.includes("Choose a clinical case")');
    assert.equal(await evaluate('document.body.innerText.includes("Create new clinical case")'),true);
    await click('Synthetic case'); await until('location.pathname.endsWith("/request-live-expert")');
    await call('Page.navigate',{url:origin+'/dashboard'}); await until('document.body.innerText.includes("Recent & Unassigned Cases")');
    await switchWorkspace('Operator Facility'); await until('document.body.innerText.includes("UL-OPERATOR")');
    await evaluate('Array.from(document.querySelectorAll("button")).find(e=>e.textContent.trim() === "Request")?.click()'); await until('document.body.innerText.includes("Choose a clinical case")');
    await click('Synthetic case'); await until('location.search.includes("expert=expert-one")');
    await call('Page.navigate',{url:origin+'/dashboard'}); await until('document.body.innerText.includes("Recent & Unassigned Cases")');
    await switchWorkspace('Operator Facility'); await until('document.body.innerText.includes("UL-OPERATOR")');
    await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true}); await pause(200);
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true);
    await screenshot('operator-mobile');
    await click('Join'); await until('location.pathname.includes("/dashboard/live-sessions/test-session")');
    await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1050,deviceScaleFactor:1,mobile:false});
    empty = true; await call('Page.navigate',{url:origin+'/dashboard'}); await until('document.body.innerText.includes("Everything is up to date.")');
    await switchWorkspace('Operator Facility'); await until('document.body.innerText.includes("No clinical cases yet.")');
    assert.equal(await evaluate('document.body.innerText.includes("No experts are currently available.")'),true);
    console.log('Passed manager/operator browser checks: responsive layouts, membership switching, tabs/pagination, assignment/schedule/request entry points, preferred expert, invitation dialog, join, partial failure/retry, empty states and no automatic media.');
  } finally {
    if (call && ws?.readyState === WebSocket.OPEN) await call('Browser.close').catch(() => {});
    ws?.close();
    chrome?.kill();
    await pause(500);
    assert.equal(path.dirname(profile), path.resolve(os.tmpdir()));
    assert.ok(path.basename(profile).startsWith('ultralink-operations-test-'));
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
