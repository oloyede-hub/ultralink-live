import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const jsx = require('react/jsx-runtime');
const pageSource = readFileSync(
  new URL('../src/app/(dashboard)/dashboard/page.tsx', import.meta.url),
  'utf8',
);
function renderDashboard(role, globalRole = 'USER') {
  const exports = {};
  const stub = (name) => ({ [name]: name });
  const currentMember = role ? { role } : null;
  const dependencies = {
    '@/features/auth/hook/use-current-user': {
      useCurrentUser: () => ({ data: { role: globalRole } }),
    },
    '@/features/workspace/hooks/use-getWorkspace': {
      useGetWorkspace: () => ({ data: { member: currentMember } }),
    },
    '@/features/auth/store/auth.store': { useAuthStore: (select) => select({ currentMember }) },
    '@/constants/app': {
      ROLE: { SUPER_ADMIN: 'SUPER_ADMIN' },
      WORKSPACE_ROLE: Object.fromEntries(
        ['OWNER', 'EXPERT', 'OPERATOR', 'MANAGER'].map((role) => [role, role]),
      ),
    },
    '@/components/shared/EmptyState/empty-state': stub('EmptyState'),
    '@/components/common/loader': stub('AppLoading'),
    'react/jsx-runtime': jsx,
  };
  for (const role of ['Owner', 'Expert', 'Operator', 'Manager', 'Admin'])
    dependencies['./components/' + role.toLowerCase() + '-dashboard'] = stub(role + 'Dashboard');
  vm.runInNewContext(
    ts.transpileModule(pageSource, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText,
    {
      exports,
      require: (id) => {
        assert.ok(dependencies[id], 'Unexpected dependency ' + id);
        return dependencies[id];
      },
    },
  );
  return exports.default();
}
test('workspace members receive role dashboards; global admins receive the platform dashboard', () => {
  for (const [role, expected] of [
    ['OWNER', 'Owner'],
    ['EXPERT', 'Expert'],
    ['MANAGER', 'Manager'],
    ['OPERATOR', 'Operator'],
  ]) {
    assert.equal(renderDashboard(role).type, expected + 'Dashboard');
    assert.equal(renderDashboard(role, 'SUPER_ADMIN').type, 'AdminDashboard');
  }
});
test('switching owner to expert switches the dashboard immediately', () => {
  assert.equal(renderDashboard('OWNER').type, 'OwnerDashboard');
  assert.equal(renderDashboard('EXPERT').type, 'ExpertDashboard');
});
test('missing or unknown memberships never receive the owner dashboard', () => {
  assert.equal(renderDashboard(undefined).type, 'EmptyState');
  assert.equal(renderDashboard('INVALID').type, 'EmptyState');
  assert.equal(renderDashboard(undefined, 'SUPER_ADMIN').type, 'AdminDashboard');
});
