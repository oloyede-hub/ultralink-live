// Real Chrome/LiveKit Cloud integration using synthetic frames only.
// Opt in: RUN_LIVEKIT_BROWSER=1 node test/livekit-cloud-browser.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const ts = require('typescript');
const {
  AccessToken,
  RoomServiceClient,
  TrackSource,
} = require('../../backend/node_modules/livekit-server-sdk');
require('../../backend/node_modules/dotenv').config({
  path: path.resolve(__dirname, '../../../.env.development'),
  quiet: true,
});
if (process.env.RUN_LIVEKIT_BROWSER !== '1')
  throw Error('Set RUN_LIVEKIT_BROWSER=1 to run the temporary Cloud room test.');
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const roomName = 'ultralink-browser-test-' + randomUUID();
const url = process.env.LIVEKIT_URL;
if (!url || !process.env.LIVEKIT_API_KEY || !process.env.LIVEKIT_API_SECRET)
  throw Error('Configure backend LiveKit credentials first.');
const cloud = new RoomServiceClient(
  url.replace(/^ws/, 'http'),
  process.env.LIVEKIT_API_KEY,
  process.env.LIVEKIT_API_SECRET,
  { requestTimeout: 10 },
);
const bundle = ['livekit-tracks', 'livekit-media']
  .map((name) => {
    const compiled = ts.transpileModule(
      fs.readFileSync(
        path.join(__dirname, '../src/features/live-collaboration/lib/' + name + '.ts'),
        'utf8',
      ),
      { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } },
    ).outputText;
    return (
      '(function(){const exports={}; const require=n=>n==="livekit-client"?window.LivekitClient:window.modules[n];\n' +
      compiled +
      '\nwindow.modules["./' +
      name +
      '"]=exports;})();'
    );
  })
  .join('\n');
const sdk = path.join(path.dirname(require.resolve('livekit-client')), 'livekit-client.umd.js');
const server = http.createServer((request, response) => {
  if (request.url === '/sdk.js') {
    response.setHeader('Content-Type', 'application/javascript');
    response.end(fs.readFileSync(sdk));
  } else if (request.url === '/app.js') {
    response.setHeader('Content-Type', 'application/javascript');
    response.end('window.modules={};\n' + bundle);
  } else {
    response.setHeader('Content-Type', 'text/html');
    response.end(
      '<!doctype html><html><body><script src="/sdk.js"></script><script src="/app.js"></script></body></html>',
    );
  }
});
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ultralink-livekit-test-'));
let chrome, ws, call;
async function token(identity, role, auxiliary = false) {
  const access = new AccessToken(process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET, {
    identity,
    ttl: 300,
    metadata: JSON.stringify({ role }),
  });
  access.addGrant({
    room: roomName,
    roomJoin: true,
    canPublish: true,
    canSubscribe: !auxiliary,
    canPublishSources: auxiliary
      ? [TrackSource.CAMERA]
      : [TrackSource.CAMERA, TrackSource.MICROPHONE],
    canPublishData: false,
    canUpdateOwnMetadata: false,
  });
  return { token: await access.toJwt(), serverUrl: url, roomName, identity, provider: 'LIVEKIT' };
}
async function run() {
  try {
    await cloud.createRoom({ name: roomName, emptyTimeout: 60 });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    chrome = spawn(
      process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
      [
        '--headless=new',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-background-timer-throttling',
        '--autoplay-policy=no-user-gesture-required',
        '--remote-debugging-port=0',
        '--user-data-dir=' + profile,
        'about:blank',
      ],
      { windowsHide: true, stdio: 'ignore' },
    );
    let debugPort;
    for (let i = 0; i < 100; i++) {
      try {
        debugPort = fs
          .readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8')
          .split('\n')[0];
        break;
      } catch {
        await pause(100);
      }
    }
    assert.ok(debugPort, 'Chrome debugging port available');
    const pages = await (await fetch('http://127.0.0.1:' + debugPort + '/json')).json();
    ws = new WebSocket(pages.find((page) => page.type === 'page').webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });
    let sequence = 0,
      loaded;
    const pending = new Map();
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.id && pending.has(data.id)) {
        const entry = pending.get(data.id);
        pending.delete(data.id);
        clearTimeout(entry.timer);
        data.error ? entry.reject(Error(data.error.message)) : entry.resolve(data.result);
      }
      if (data.method === 'Page.loadEventFired') loaded?.();
    };
    call = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const id = ++sequence,
          timer = setTimeout(() => {
            pending.delete(id);
            reject(Error('Browser operation timed out: ' + method));
          }, 60000);
        pending.set(id, { resolve, reject, timer });
        ws.send(JSON.stringify({ id, method, params }));
      });
    await call('Page.enable');
    const ready = new Promise((resolve) => {
      loaded = resolve;
    });
    await call('Page.navigate', { url: 'http://127.0.0.1:' + server.address().port });
    await ready;
    const grants = await Promise.all([
      token('operator', 'OPERATOR'),
      token('expert', 'EXPERT'),
      token('camera:test', 'AUXILIARY', true),
    ]);
    const result = await call('Runtime.evaluate', {
      expression: '(' + browserChecks.toString() + ')(' + JSON.stringify(grants) + ')',
      awaitPromise: true,
      returnByValue: true,
    });
    if (result.exceptionDetails)
      throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    assert.equal(result.result.value, 9);
    await cloud.removeParticipant(roomName, 'expert');
    const revoked = await call('Runtime.evaluate', {
      expression:
        '(async()=>{await window.until(()=>window.expertState==="ENDED");return window.expertState;})()',
      awaitPromise: true,
      returnByValue: true,
    });
    assert.equal(revoked.result.value, 'ENDED', 'Cloud revocation disconnects the browser');
    console.log(
      'Passed 10 real-browser LiveKit Cloud checks: distinct feeds, decoded pixels, audio, source replacement/removal, phone isolation and revocation.',
    );
  } finally {
    if (call && ws?.readyState === WebSocket.OPEN) await call('Browser.close').catch(() => {});
    ws?.close();
    chrome?.kill();
    server.close();
    await cloud.deleteRoom(roomName);
    await pause(500);
    assert.equal(path.dirname(profile), path.resolve(os.tmpdir()));
    assert.ok(path.basename(profile).startsWith('ultralink-livekit-test-'));
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
async function browserChecks(grants) {
  const { LiveKitMedia } = window.modules['./livekit-media'];
  const until = (window.until = async (predicate) => {
    const start = Date.now();
    while (!predicate()) {
      if (Date.now() - start > 25000) throw Error('Expected media condition timed out');
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  });
  const verify = (condition, description) => {
    if (!condition) throw Error(description);
  };
  const video = (color) => {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    const paint = () => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 320, 240);
    };
    paint();
    setInterval(paint, 50);
    return canvas.captureStream(15);
  };
  const context = new AudioContext();
  await context.resume();
  const oscillator = context.createOscillator(),
    destination = context.createMediaStreamDestination();
  oscillator.connect(destination);
  oscillator.start();
  let remote = [],
    phoneRemote = [],
    errors = [];
  const noop = () => {};
  const operator = new LiveKitMedia(noop, noop, noop, (error) => {
    if (error) errors.push(error);
  });
  const expert = new LiveKitMedia(
    (value) => {
      remote = value;
    },
    (value) => {
      window.expertState = value;
    },
    noop,
    noop,
  );
  const phone = new LiveKitMedia(
    (value) => {
      phoneRemote = value;
    },
    noop,
    noop,
    noop,
  );
  const sources = {
    ultrasound: video('red'),
    probe: video('blue'),
    camera: video('green'),
    audio: destination.stream,
  };
  await operator.connect(grants[0], sources, false);
  await expert.connect(grants[1], {}, false);
  await until(() => remote.length === 4);
  verify(
    new Set(remote.map((source) => source.kind)).size === 4,
    'All four operator feeds remain distinct',
  );
  verify(
    remote.some((source) => source.kind === 'audio' && source.stream.getAudioTracks().length === 1),
    'Expert receives audio',
  );
  const publication = [...operator.room.localParticipant.trackPublications.values()].find(
    (p) => p.trackName === 'ultrasound',
  );
  const sid = publication.trackSid;
  const element = document.createElement('video');
  element.muted = true;
  element.autoplay = true;
  document.body.append(element);
  element.srcObject = remote.find((source) => source.kind === 'ultrasound').stream;
  await element.play();
  await until(() => element.readyState >= 2 && element.videoWidth > 0);
  const capture = document.createElement('canvas');
  capture.width = capture.height = 8;
  const pixels = () => {
    const ctx = capture.getContext('2d');
    ctx.drawImage(element, 0, 0, 8, 8);
    return ctx.getImageData(4, 4, 1, 1).data;
  };
  await until(() => pixels()[0] > 180 && pixels()[1] < 70);
  verify(element.videoWidth === 320, 'Remote frames decode at the source dimensions');
  const next = { ...sources, ultrasound: video('yellow') };
  await operator.update(next);
  await until(() => pixels()[0] > 180 && pixels()[1] > 180);
  verify(publication.trackSid === sid, 'Changing a source preserves its publication');
  await operator.update({ ...next, probe: undefined });
  await until(() => !remote.some((source) => source.kind === 'probe'));
  await phone.connect(grants[2], { probe: video('blue') }, true);
  await until(() =>
    remote.some((source) => source.kind === 'probe' && source.peer.role === 'AUXILIARY'),
  );
  verify(phoneRemote.length === 0, 'Phone never receives room media');
  verify(
    [...phone.room.remoteParticipants.values()].every((p) =>
      [...p.trackPublications.values()].every((t) => !t.isSubscribed),
    ),
    'Phone subscriptions are disabled',
  );
  verify(!errors.length, 'All operator publications succeed');
  return 9;
}
run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
