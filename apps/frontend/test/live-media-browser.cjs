const assert = require('node:assert/strict');
const { Track } = require('livekit-client');
const ts = require('typescript');
const fs = require('node:fs');
const path = require('node:path');
const file = fs.readFileSync(
  path.join(__dirname, '../src/features/live-collaboration/lib/livekit-tracks.ts'),
  'utf8',
);
const transpiled = ts.transpileModule(file, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    esModuleInterop: true,
  },
}).outputText;
const mod = { exports: {} };
const fn = new Function('exports', 'require', 'module', transpiled);
fn(mod.exports, require, mod);
const { sourceFor, remoteSource } = mod.exports;
global.MediaStream = class {
  constructor(tracks) {
    this.tracks = tracks;
  }
};

const checks = [];
checks.push(sourceFor('ultrasound') === Track.Source.Camera);
checks.push(sourceFor('probe') === Track.Source.Camera);
checks.push(sourceFor('audio') === Track.Source.Microphone);

const publication = {
  track: { mediaStreamTrack: { id: 'track-1' } },
  trackName: 'ultrasound',
  source: Track.Source.Camera,
  isMuted: false,
};
const participant = {
  identity: 'operator-1',
  name: 'Operator',
  metadata: JSON.stringify({ role: 'OPERATOR' }),
};
const remote = remoteSource(publication, participant);
checks.push(Boolean(remote));
checks.push(remote.kind === 'ultrasound');
checks.push(remote.peer.role === 'OPERATOR');

const denied = remoteSource(publication, {
  ...participant,
  metadata: JSON.stringify({ role: 'EXPERT' }),
});
checks.push(denied === undefined);

console.log(`Passed ${checks.filter(Boolean).length} LiveKit source contract checks.`);
assert.deepEqual(checks, [true, true, true, true, true, true, true]);
