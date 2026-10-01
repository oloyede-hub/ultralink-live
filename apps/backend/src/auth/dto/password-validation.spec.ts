import { validateSync } from 'class-validator';
import { LoginDto } from './login.dto';
import { RegisterDto } from './register.dto';
import { ChangePasswordDto } from './change-password.dto';
import { ResetPasswordDto } from './reset-password.dto';

const cases: [string, unknown, boolean][] = [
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

const flows = [
  { name: 'login', create: () => new LoginDto(), field: 'password' },
  { name: 'registration', create: () => new RegisterDto(), field: 'password' },
  {
    name: 'password change',
    create: () => new ChangePasswordDto(),
    field: 'newPassword',
  },
  {
    name: 'password reset',
    create: () => new ResetPasswordDto(),
    field: 'newPassword',
  },
];

describe.each(flows)('$name password validation', ({ create, field }) => {
  it.each(cases)('%s', (_name, password, accepted) => {
    const dto = Object.assign(create(), { [field]: password });
    const errors = validateSync(dto).filter(
      (error) => error.property === field,
    );
    expect(errors.length === 0).toBe(accepted);
  });
});

it('allows an existing password to be used to change to a compliant password', () => {
  const dto = Object.assign(new ChangePasswordDto(), {
    currentPassword: 'oldpassword',
    newPassword: 'Newpass1!',
  });
  expect(validateSync(dto)).toEqual([]);
});
