import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const require = createRequire(import.meta.url);
function loadSchema(name) {
  const filename = new URL('../src/features/auth/schemas/' + name + '.ts', import.meta.url);
  const { outputText } = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const loaded = { exports: {} };
  vm.runInNewContext(outputText, {
    exports: loaded.exports,
    require: (id) => (id.startsWith('./') ? loadSchema(id.slice(2)) : require(id)),
  });
  return loaded.exports;
}

const { loginSchema } = loadSchema('login.schema');
const { registerSchema } = loadSchema('register.schema');
const cases = [
  ['minimum length', 'Abcdef1!', true],
  ['maximum length', 'Aa1!' + 'x'.repeat(68), true],
  ['too short', 'Abcd1!x', false],
  ['too long', 'Aa1!' + 'x'.repeat(69), false],
  ['missing uppercase', 'abcdef1!', false],
  ['missing lowercase', 'ABCDEF1!', false],
  ['missing number', 'Abcdefg!', false],
  ['missing special character', 'Abcdef12', false],
  ['whitespace is not a special character', 'Abcdef1 ', false],
  ['underscore is a special character', 'Abcdef1_', true],
  ['spaces are preserved', ' Abcdef1! ', true],
  ['empty', '', false],
  ['missing', undefined, false],
  ['null', null, false],
  ['non-string', 12345678, false],
];

for (const [flow, schema] of [
  ['login', loginSchema],
  ['registration', registerSchema],
]) {
  for (const [name, password, accepted] of cases) {
    test(flow + ': ' + name, () => {
      const result = schema.safeParse({
        firstName: 'Test',
        lastName: 'User',
        email: 'test@example.com',
        password,
      });
      assert.equal(result.success, accepted);
      if (result.success) assert.equal(result.data.password, password);
      else assert.ok(result.error.issues.some((issue) => issue.path[0] === 'password'));
    });
  }
}
