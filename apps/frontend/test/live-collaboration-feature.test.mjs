import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const source = new URL('../src/', import.meta.url),
  feature = new URL('features/live-collaboration/', source);
const folders = [
  'live-collaboration',
  'collaboration-hub',
  'request-live-expert',
  'schedule-collaboration',
];
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? files(new URL(e.name + '/', dir))
      : /\.tsx?$/.test(e.name)
        ? [new URL(e.name, dir)]
        : [],
  );
}
test('collaboration UI uses feature hooks and stays within 250 lines', () => {
  for (const folder of folders)
    for (const file of files(new URL('components/' + folder + '/', source))) {
      const text = readFileSync(file, 'utf8'),
        tree = ts.createSourceFile(
          file.pathname,
          text,
          ts.ScriptTarget.Latest,
          true,
          ts.ScriptKind.TSX,
        );
      for (const node of tree.statements)
        if (ts.isImportDeclaration(node) && !node.importClause?.isTypeOnly) {
          const name = node.moduleSpecifier.text;
          assert.ok(
            !['@/lib/axios', 'axios', '@tanstack/react-query', 'socket.io-client'].includes(name),
            file.pathname + ' imports ' + name,
          );
          assert.ok(
            !name.includes('features/live-collaboration/api/'),
            file.pathname + ' imports an API adapter',
          );
        }
      assert.doesNotMatch(text, /\bfetch\s*\(/);
      if (file.pathname.endsWith('.tsx'))
        assert.ok(
          text.trimEnd().split(/\r?\n/).length <= 250,
          file.pathname + ' exceeds 250 lines',
        );
    }
});
test('feature APIs and hooks do not depend on UI components', () => {
  for (const file of files(feature))
    assert.doesNotMatch(readFileSync(file, 'utf8'), /from\s+['"]@\/components\//, file.pathname);
});
function load(file, mocks) {
  const output = ts.transpileModule(readFileSync(new URL(file, feature), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(output, {
    exports: module.exports,
    require: (name) => {
      assert.ok(name in mocks, 'Unexpected dependency ' + name);
      return mocks[name];
    },
    FormData,
    Blob,
  });
  return module.exports;
}
test('session API preserves workspace routes, payloads and abort signals', async () => {
  const calls = [],
    api = Object.fromEntries(
      ['get', 'post', 'delete'].map((method) => [
        method,
        (...args) => {
          calls.push({ method, args });
          return Promise.resolve({ data: { id: 'result' } });
        },
      ]),
    );
  const expert = load('api/live-expert.api.ts', { '@/lib/axios': { api } }),
    { liveSessionApi: session } = load('api/live-session.api.ts', {
      '@/lib/axios': { api },
      './live-expert.api': expert,
    });
  assert.equal(calls.length, 0);
  await session.join('w', 's');
  assert.equal(calls.at(-1).method, 'post');
  assert.equal(calls.at(-1).args[0], '/workspaces/w/live-sessions/s/join');
  await session.token('w', 's');
  assert.equal(calls.at(-1).args[0], '/workspaces/w/live-sessions/s/media/token');
  await session.send('w', 's', 'Case message');
  assert.equal(calls.at(-1).args[1].content, 'Case message');
  const controller = new AbortController();
  await session.previewCapture('w', 'c', 'f', controller.signal);
  assert.equal(calls.at(-1).args[0], '/workspaces/w/cases/c/attachments/f');
  assert.equal(calls.at(-1).args[1].signal, controller.signal);
  assert.equal(calls.at(-1).args[1].responseType, 'blob');
  await session.redeemPhone('one-time-token');
  assert.equal(calls.at(-1).args[0], '/live-camera/redeem');
  assert.equal(calls.at(-1).args[1].token, 'one-time-token');
});
test('capture hook preserves paired frames, metadata, retry identity and invalidation', async () => {
  const invalidated = [];
  let body;
  const { useSaveCapture } = load('hooks/use-session-captures.ts', {
    react: {},
    '@tanstack/react-query': {
      useQueryClient: () => ({
        invalidateQueries: ({ queryKey }) => invalidated.push(Array.from(queryKey)),
      }),
      useMutation: (options) => options,
    },
    '../api/live-session.api': {
      liveSessionApi: {
        saveCapture: (w, s, data) => {
          assert.equal(w, 'w');
          assert.equal(s, 's');
          body = data;
          return { id: 'saved' };
        },
      },
    },
    '../lib/capture-frame': {
      frameBlob: async () => new Blob(['synthetic'], { type: 'image/png' }),
    },
  });
  const hook = useSaveCapture('w', 's');
  await hook.mutationFn({
    pair: {
      requestId: 'same-retry-id',
      ultrasound: { capturedAt: '2026-09-18T10:00:00Z' },
      probe: { capturedAt: '2026-09-18T10:00:01Z' },
    },
    items: [],
    label: 'Liver',
    note: 'Test note',
  });
  assert.equal(body.get('requestId'), 'same-retry-id');
  assert.equal(body.getAll('frames').length, 2);
  assert.equal(JSON.parse(body.get('metadata')).note, 'Test note');
  assert.equal(JSON.parse(body.get('metadata')).probeCapturedAt, '2026-09-18T10:00:01Z');
  hook.onSuccess();
  assert.deepEqual(invalidated, [['clinical-captures', 'w', 's'], ['clinical-case']]);
});
