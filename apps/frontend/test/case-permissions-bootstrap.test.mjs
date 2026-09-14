import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import ts from 'typescript';

const loadDependency = createRequire(import.meta.url);

// Run the existing hooks with controlled API responses and synchronous selectors.
function loadSource(relativePath, dependencies = {}) {
  const filename = fileURLToPath(new URL(`../src/${relativePath}`, import.meta.url));
  const { outputText } = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    fileName: filename,
  });
  const loadedModule = { exports: {} };
  vm.runInNewContext(
    outputText,
    {
      module: loadedModule,
      exports: loadedModule.exports,
      require: (name) => dependencies[name] ?? loadDependency(name),
    },
    { filename },
  );
  return loadedModule.exports;
}

function fixture(role, options = {}) {
  const { useAuthStore: store } = loadSource('features/auth/store/auth.store.ts');
  const user = { id: 'user-1', email: 'owner@example.test', role: 'USER' };
  const workspace = { id: 'workspace-1', ownerId: role === 'OWNER' ? user.id : 'other-owner' };
  const member = { id: 'member-1', role };
  store.getState().setAccessToken('restored-session');
  const dependencies = {
    react: { useCallback: (callback) => callback },
    '@/features/auth/store/auth.store': { useAuthStore: (selector) => selector(store.getState()) },
    '@/features/auth/api/auth.api': {
      authApi: {
        getCurrentUser: async () => {
          if (options.authFails) throw new Error('Session expired');
          return user;
        },
      },
    },
    '@/features/workspace/api/workspace.api': {
      workspaceApi: { getMine: async () => ({ data: { workspace, member } }) },
    },
    '@/features/profile/api/profile.api': {
      profileApi: { getProfile: async () => ({ data: { profileCompleted: true } }) },
    },
    '@/constants/app': {
      ONBOARDING_STEP: {
        READY: 'READY',
        NO_WORKSPACE: 'NO_WORKSPACE',
        PROFILE_INCOMPLETE: 'PROFILE_INCOMPLETE',
      },
    },
  };
  return {
    store,
    bootstrap: loadSource('features/workspace/hooks/use-bootstrap.ts', dependencies).useBootstrap()
      .bootstrap,
    permissions: loadSource('features/clinical-case/use-case-permissions.ts', dependencies)
      .useCasePermissions,
  };
}

for (const role of ['OWNER', 'MANAGER', 'OPERATOR', 'EXPERT']) {
  test(`${role}: restored session hydrates identity before evaluating case permissions`, async () => {
    const { store, bootstrap, permissions } = fixture(role);
    assert.equal(permissions().canCreate, false);
    assert.equal(await bootstrap(), 'READY');
    assert.equal(store.getState().user.id, 'user-1');
    assert.equal(permissions().workspaceId, 'workspace-1');
    assert.equal(permissions().canCreate, role !== 'EXPERT');
    assert.equal(permissions().canManage, role === 'OWNER' || role === 'MANAGER');
  });
}

test('owner permissions are restored again after a full page reload', async () => {
  const { store, bootstrap, permissions } = fixture('OWNER');
  await bootstrap();
  store.getState().clearAuth();
  assert.equal(permissions().canCreate, false);
  store.getState().setAccessToken('new-restored-session');
  await bootstrap();
  assert.equal(permissions().canCreate, true);
});

test('ownership in the current workspace does not grant access to another workspace', async () => {
  const { bootstrap, permissions } = fixture('OWNER');
  await bootstrap();
  assert.equal(permissions('unrelated-workspace').canCreate, false);
  assert.equal(permissions('unrelated-workspace').canManage, false);
});

test('failed identity lookup cannot finish initialization or grant case creation', async () => {
  const { bootstrap, permissions } = fixture('OWNER', { authFails: true });
  await assert.rejects(bootstrap(), /Session expired/);
  assert.equal(permissions().canCreate, false);
});
