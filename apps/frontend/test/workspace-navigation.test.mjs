import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import ts from 'typescript';

const loadDependency = createRequire(import.meta.url);
const sourceRoot = fileURLToPath(new URL('../src/', import.meta.url));

function loadSource(filename, state) {
  const { outputText } = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const loadedModule = { exports: {} };
  vm.runInNewContext(
    outputText,
    {
      module: loadedModule,
      exports: loadedModule.exports,
      require: (name) => {
        if (name === '@/features/auth/store/auth.store') {
          return { useAuthStore: (selector) => selector(state) };
        }
        if (name.startsWith('@/') || name.startsWith('.')) {
          const target = name.startsWith('@/')
            ? path.join(sourceRoot, name.slice(2))
            : path.resolve(path.dirname(filename), name);
          return loadSource(`${target}.ts`, state);
        }
        return loadDependency(name);
      },
    },
    { filename },
  );
  return loadedModule.exports;
}

function navigationFixture(role) {
  const state = {
    user: { id: 'user-1', role: 'USER' },
    currentWorkspace: { id: 'workspace-1', ownerId: 'other-owner' },
    currentMember: role ? { role } : null,
  };
  const { useWorkspaceNavigation: evaluateNavigation } = loadSource(
    path.join(sourceRoot, 'features/workspace/hooks/use-workspace-navigation.ts'),
    state,
  );
  return {
    state,
    groups: evaluateNavigation,
    links: () => evaluateNavigation().flatMap((group) => group.items.map((item) => item.href)),
  };
}

for (const role of ['OWNER', 'MANAGER', 'OPERATOR', 'EXPERT']) {
  test(`${role} navigation matches workspace capabilities`, () => {
    const { links, groups } = navigationFixture(role);
    const hrefs = links();
    for (const href of [
      '/dashboard',
      '/dashboard/cases',
      '/messages',

      '/calendar',
      '/dashboard/live-collaboration',
    ]) {
      assert.equal(hrefs.includes(href), true);
    }
    assert.equal(hrefs.includes('/meetings'), role === 'OWNER');
    assert.equal(hrefs.includes('/people'), role === 'OWNER');
    assert.equal(hrefs.includes('/profile/setup'), role !== 'OWNER');
    if (role === 'EXPERT') {
      assert.equal(
        groups()
          .flatMap((group) => group.items)
          .find((item) => item.href === '/dashboard/cases').label,
        'Assigned Cases',
      );
      for (const path of [
        '/ai',
        '/analytics',
        '/files',
        '/workspaces',
        '/settings',
        '/integrations',
      ])
        assert.equal(hrefs.includes(path), false);
    }
    assert.equal(hrefs.includes('/dashboard/create-case'), role !== 'EXPERT');
    assert.equal(hrefs.includes('/files'), role === 'OWNER');
    assert.equal(hrefs.includes('/analytics'), role === 'OWNER');
    for (const href of ['/workspaces', '/settings', '/integrations']) {
      assert.equal(hrefs.includes(href), role === 'OWNER');
    }
    assert.ok(groups().every((group) => group.items.length > 0));
  });
}

test('switching from an owned workspace to an expert membership removes management links', () => {
  const { state, links } = navigationFixture('OWNER');
  assert.ok(links().includes('/settings'));
  state.currentWorkspace = { id: 'workspace-2', ownerId: 'other-owner' };
  state.currentMember = { role: 'EXPERT' };
  assert.equal(links().includes('/settings'), false);
  assert.equal(links().includes('/dashboard/create-case'), false);
});

test('unknown and missing membership never fall back to owner navigation', () => {
  for (const role of [undefined, 'INVALID'])
    assert.equal(navigationFixture(role).links().length, 0);
  const { state, links } = navigationFixture('OWNER');
  state.user = null;
  assert.equal(links().length, 0);
});

test('verified workspace ownership uses owner navigation', () => {
  const { state, links } = navigationFixture('MANAGER');
  state.currentWorkspace.ownerId = state.user.id;
  assert.ok(links().includes('/settings'));
  state.currentMember = null;
  assert.equal(links().length, 0);
});

test('global Super Admin navigation stays platform-scoped across workspace changes', () => {
 const {state,links}=navigationFixture('OWNER');state.user.role='SUPER_ADMIN';
 const before=Array.from(links());assert.ok(before.includes('/admin/workspaces'));assert.ok(before.includes('/admin/users'));assert.equal(before.includes('/dashboard/cases'),false);
 state.currentMember={role:'EXPERT'};state.currentWorkspace={id:'another',ownerId:'other'};assert.deepEqual(Array.from(links()),before);
 state.currentMember=null;state.currentWorkspace=null;assert.deepEqual(Array.from(links()),before);
});
