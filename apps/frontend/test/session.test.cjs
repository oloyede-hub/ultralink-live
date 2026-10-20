const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const axios = require('axios');

function setup(adapter, locks) {
  const state = {
    accessToken: null,
    setAccessToken(token) {
      this.accessToken = token;
    },
    clearAuth() {
      this.accessToken = null;
    },
  };
  const exports = {};
  const source = fs.readFileSync(
    require('node:path').join(__dirname, '../src/lib/axios.ts'),
    'utf8',
  );
  vm.runInNewContext(
    ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
    }).outputText,
    {
      exports,
      process: { env: {} },
      navigator: { locks },
      require: (name) => (name === 'axios' ? axios : { useAuthStore: { getState: () => state } }),
    },
  );
  exports.api.defaults.adapter = adapter;
  return { ...exports, state };
}
const ok = (config, data) => ({ config, data, status: 200, statusText: 'OK', headers: {} });
const unauthorized = (config) =>
  new axios.AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, null, {
    config,
    status: 401,
    data: {},
    headers: {},
  });

test('simultaneous restoration and expired requests share one refresh', async () => {
  let refreshes = 0;
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const app = setup(async (config) => {
    if (config.url === '/auth/refresh') {
      refreshes++;
      await gate;
      return ok(config, { accessToken: 'renewed' });
    }
    if (config.headers.Authorization !== 'Bearer renewed') throw unauthorized(config);
    return ok(config, { ready: true });
  });
  const first = app.refreshAccessToken();
  const second = app.refreshAccessToken();
  assert.equal(first, second);
  const request = app.api.get('/auth/me');
  await new Promise((resolve) => setImmediate(resolve));
  release();
  await Promise.all([first, second, request]);
  assert.equal(refreshes, 1);
  assert.equal(app.state.accessToken, 'renewed');
});

test('network and server failures preserve auth and allow retry', async () => {
  let fail = true;
  const app = setup(async (config) => {
    if (fail) throw new axios.AxiosError('Offline', 'ERR_NETWORK', config);
    return ok(config, { accessToken: 'recovered' });
  });
  app.state.accessToken = 'existing';
  await assert.rejects(app.refreshAccessToken());
  assert.equal(app.state.accessToken, 'existing');
  fail = false;
  await app.refreshAccessToken();
  assert.equal(app.state.accessToken, 'recovered');
});

test('invalid refresh credentials clear auth without a refresh loop', async () => {
  let calls = 0;
  const app = setup(async (config) => {
    calls++;
    throw unauthorized(config);
  });
  app.state.accessToken = 'expired';
  await assert.rejects(app.api.get('/auth/me'));
  assert.equal(calls, 2);
  assert.equal(app.state.accessToken, null);
});

test('uses a shared browser lock to coordinate tabs', async () => {
  const names = [];
  const app = setup(async (config) => ok(config, { accessToken: 'renewed' }), {
    request: async (name, callback) => {
      names.push(name);
      return callback();
    },
  });
  await app.refreshAccessToken();
  assert.deepEqual(names, ['ultralink-session-refresh']);
});

test('two tabs serialize requests and send the latest rotated cookie', async () => {
  let tail = Promise.resolve();
  const locks = {
    request(_name, callback) {
      const operation = tail.then(callback);
      tail = operation.catch(() => {});
      return operation;
    },
  };
  let cookie = 'initial';
  let expected = cookie;
  let calls = 0;
  const adapter = async (config) => {
    const sentCookie = cookie;
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(sentCookie, expected);
    expected = cookie = `rotated-${++calls}`;
    return ok(config, { accessToken: cookie });
  };
  const firstTab = setup(adapter, locks);
  const secondTab = setup(adapter, locks);
  await Promise.all([firstTab.refreshAccessToken(), secondTab.refreshAccessToken()]);
  assert.equal(calls, 2);
  assert.equal(firstTab.state.accessToken, 'rotated-1');
  assert.equal(secondTab.state.accessToken, 'rotated-2');
});

test('session restoration distinguishes invalid credentials from temporary failures', async () => {
  const source = fs.readFileSync(
    require('node:path').join(__dirname, '../src/hooks/useRestoreSession.ts'),
    'utf8',
  );
  let failure;
  const state = { accessToken: null };
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText,
    {
      exports,
      require: (name) =>
        name === 'react'
          ? { useCallback: (fn) => fn }
          : name.includes('auth.store')
            ? { useAuthStore: { getState: () => state } }
            : {
                isAuthenticationError: (error) => error.status === 401,
                refreshAccessToken: async () => {
                  if (failure) throw failure;
                },
              },
    },
  );
  const { restoreSession } = exports.useRestoreSession();
  assert.equal(await restoreSession(), true);
  failure = { status: 401 };
  assert.equal(await restoreSession(), false);
  failure = { status: 503 };
  await assert.rejects(restoreSession(), (error) => error === failure);
  state.accessToken = 'active';
  assert.equal(await restoreSession(), true);
});

test('server failures preserve the session', async () => {
  const app = setup(async (config) => {
    throw new axios.AxiosError('Unavailable', 'ERR_BAD_RESPONSE', config, null, { status: 503 });
  });
  app.state.accessToken = 'existing';
  await assert.rejects(app.refreshAccessToken());
  assert.equal(app.state.accessToken, 'existing');
});
