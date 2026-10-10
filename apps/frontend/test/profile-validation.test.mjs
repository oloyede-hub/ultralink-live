import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const dependencies = createRequire(import.meta.url);
function load(filename) {
  const { outputText } = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const loadedModule = { exports: {} };
  vm.runInNewContext(outputText, {
    exports: loadedModule.exports,
    require: (name) =>
      name === '@/features/auth/schemas/password.schema'
        ? load(new URL('../src/features/auth/schemas/password.schema.ts', import.meta.url))
        : dependencies(name),
  });
  return loadedModule.exports;
}
const { personalProfileSchema, professionalProfileSchema, changePasswordSchema } = load(
  new URL('../src/features/profile/schema/profile-edit.schema.ts', import.meta.url),
);
const personal = {
  firstName: ' Test ',
  lastName: ' User ',
  phoneNumber: '',
  professionalTitle: '',
  location: '',
  bio: '',
};
test('personal details support missing optional values and trim names', () => {
  const parsed = personalProfileSchema.parse(personal);
  assert.equal(parsed.firstName, 'Test');
  assert.equal(parsed.phoneNumber, '');
});
for (const [field, value] of [
  ['firstName', '   '],
  ['phoneNumber', 'not a number'],
  ['bio', 'x'.repeat(501)],
  ['location', 'x'.repeat(151)],
])
  test(`validates ${field}`, () =>
    assert.equal(personalProfileSchema.safeParse({ ...personal, [field]: value }).success, false));
test('generic profile updates do not contain email, roles, avatar URLs or verification', () => {
  const parsed = personalProfileSchema.parse({
    ...personal,
    email: 'other@example.invalid',
    role: 'OWNER',
    avatarUrl: 'blob:fake',
    emailVerified: true,
  });
  for (const field of ['email', 'role', 'avatarUrl', 'emailVerified'])
    assert.equal(field in parsed, false);
});
const professional = {
  professionalTitle: '',
  profession: '',
  specialty: '',
  yearsExperience: '',
  licenseNumber: '',
  registrationAuthority: '',
  country: '',
  hospital: '',
  department: '',
  bio: '',
};
test('professional optional fields are supported without invented credentials', () =>
  assert.equal(professionalProfileSchema.safeParse(professional).success, true));
for (const yearsExperience of ['-1', '2.5', '81', 'abc'])
  test(`rejects experience ${yearsExperience}`, () =>
    assert.equal(
      professionalProfileSchema.safeParse({ ...professional, yearsExperience }).success,
      false,
    ));
test('password confirmation must match and strength rules are reused', () => {
  assert.equal(
    changePasswordSchema.safeParse({
      currentPassword: 'OldPassword123!',
      newPassword: 'NewPassword123!',
      confirmPassword: 'different',
    }).success,
    false,
  );
  assert.equal(
    changePasswordSchema.safeParse({
      currentPassword: 'OldPassword123!',
      newPassword: 'NewPassword123!',
      confirmPassword: 'NewPassword123!',
    }).success,
    true,
  );
});
