import { requestClear, requestAdminAuthRegister, requestAdminUserDetails } from './helper';
import { MIN_PASSWORD_LENGTH, MIN_NAME_LENGTH, MAX_NAME_LENGTH } from '../authHelper';
import { AdminAuthRegisterResponse, AdminUserDetailsResponse } from '../authTypes';

describe('requestAdminAuthRegister', () => {
  beforeEach(() => {
    requestClear();
  });

  describe('Success Cases', () => {
    test('requestAdminAuthRegister valid data', () => {
      const response = requestAdminAuthRegister('foo@example.com', 'password1!', 'Foo', 'Bar');

      expect(response).toStrictEqual({ session: expect.any(String) });
    });
  });
  describe('Error Cases', () => {
    test('requestAdminAuthRegister email invalid', () => {
      const noAtOrDomain = requestAdminAuthRegister('notanemail', 'password1!', 'Foo', 'Bar');
      expect(noAtOrDomain).toStrictEqual({ error: 'INVALID_EMAIL', message: expect.any(String) });

      const invalidDomain = requestAdminAuthRegister('notanemail@notadomain', 'password1!', 'Foo', 'Bar');
      expect(invalidDomain).toStrictEqual({ error: 'INVALID_EMAIL', message: expect.any(String) });

      const invalidCharacters = requestAdminAuthRegister('nota         $$$$      nemail@notadomain.com', 'password1!', 'Foo', 'Bar');
      expect(invalidCharacters).toStrictEqual({ error: 'INVALID_EMAIL', message: expect.any(String) });
    });

    test('requestAdminAuthRegister email duplicate', () => {
      // dont test whether it failed because thats in the first test case?
      requestAdminAuthRegister('foo@example.com', 'password1!', 'Foo', 'Bar');

      const uniqueEmail = requestAdminAuthRegister('bar@example.com', 'password1!', 'Foo', 'Bar');
      expect(uniqueEmail).toStrictEqual({ session: expect.any(String) }); // should work

      const alreadyUsedEmail = requestAdminAuthRegister('foo@example.com', 'randompassw0rd$', 'jeff', 'chris');
      expect(alreadyUsedEmail).toStrictEqual({ error: 'INVALID_EMAIL', message: expect.any(String) });
    });

    test('requestAdminAuthRegister firstname invalid characters', () => {
      const response1 = requestAdminAuthRegister('foo@example.com', 'password1!', 'Foo$@', 'Bar');
      expect(response1).toStrictEqual({ error: 'INVALID_FIRST_NAME', message: expect.any(String) });

      const response2 = requestAdminAuthRegister('foo@example.com', 'password1!', 'Foo!&', 'Bar');
      expect(response2).toStrictEqual({ error: 'INVALID_FIRST_NAME', message: expect.any(String) });
    });

    test('requestAdminAuthRegister firstname invalid length', () => {
      const tooShort = requestAdminAuthRegister('foo@example.com', 'password1!', 'a'.repeat(MIN_NAME_LENGTH - 1), 'Bar');
      expect(tooShort).toStrictEqual({ error: 'INVALID_FIRST_NAME', message: expect.any(String) });

      const two = requestAdminAuthRegister('bar@example.com', 'password1!', 'a'.repeat(MIN_NAME_LENGTH), 'Bar');
      expect(two).toStrictEqual({ session: expect.any(String) });

      const twenty = requestAdminAuthRegister('baz@example.com', 'password1!', 'a'.repeat(MAX_NAME_LENGTH), 'Bar');
      expect(twenty).toStrictEqual({ session: expect.any(String) });

      const tooLong = requestAdminAuthRegister('bat@example.com', 'password1!', 'a'.repeat(MAX_NAME_LENGTH + 1), 'Bar');
      expect(tooLong).toStrictEqual({ error: 'INVALID_FIRST_NAME', message: expect.any(String) });
    });

    test('requestAdminAuthRegister lastname invalid characters', () => {
      const response1 = requestAdminAuthRegister('foo@example.com', 'password1!', 'Foo', 'Bar$@');
      expect(response1).toStrictEqual({ error: 'INVALID_LAST_NAME', message: expect.any(String) });

      const response2 = requestAdminAuthRegister('foo@example.com', 'password1!', 'Foo', 'Bar!&');
      expect(response2).toStrictEqual({ error: 'INVALID_LAST_NAME', message: expect.any(String) });
    });

    test('requestAdminAuthRegister lastname invalid length', () => {
      const tooShort = requestAdminAuthRegister('foo@example.com', 'password1!', 'Foo', 'a'.repeat(MIN_NAME_LENGTH - 1));
      expect(tooShort).toStrictEqual({ error: 'INVALID_LAST_NAME', message: expect.any(String) });

      const two = requestAdminAuthRegister('bar@example.com', 'password1!', 'Bar', 'a'.repeat(MIN_NAME_LENGTH));
      expect(two).toStrictEqual({ session: expect.any(String) });

      const twenty = requestAdminAuthRegister('baz@example.com', 'password1!', 'Bar', 'a'.repeat(MAX_NAME_LENGTH));
      expect(twenty).toStrictEqual({ session: expect.any(String) });

      const tooLong = requestAdminAuthRegister('boo@example.com', 'password1!', 'Bar', 'a'.repeat(MAX_NAME_LENGTH + 1));
      expect(tooLong).toStrictEqual({ error: 'INVALID_LAST_NAME', message: expect.any(String) });
    });

    test('requestAdminAuthRegister password invalid characters', () => {
      const noNumberNoLetter = requestAdminAuthRegister('foo@example.com', '$$$$$$$$$$', 'Foo', 'Bar');
      expect(noNumberNoLetter).toStrictEqual({ error: 'INVALID_PASSWORD', message: expect.any(String) });

      const noNumber = requestAdminAuthRegister('bar@example.com', 'onlyletters', 'Foo', 'Bar');
      expect(noNumber).toStrictEqual({ error: 'INVALID_PASSWORD', message: expect.any(String) });

      const noLetter = requestAdminAuthRegister('baz@example.com', '012346789', 'Foo', 'Bar');
      expect(noLetter).toStrictEqual({ error: 'INVALID_PASSWORD', message: expect.any(String) });

      const manyNumberManyLetter = requestAdminAuthRegister('boo@example.com', 'aaaa11112b', 'Foo', 'Bar');
      expect(manyNumberManyLetter).toStrictEqual({ session: expect.any(String) });

      // test if uppercase count
      const manyNumberManyLetterUppercase = requestAdminAuthRegister('bat@example.com', 'AAAA11112B', 'Foo', 'Bar');
      expect(manyNumberManyLetterUppercase).toStrictEqual({ session: expect.any(String) });
    });

    test('requestAdminAuthRegister password invalid length', () => {
      const passwordValid = '1' + 'a'.repeat(MIN_PASSWORD_LENGTH - 1); // -1 account for digit
      const passwordLong = '1' + 'a'.repeat(MIN_PASSWORD_LENGTH);
      const passwordShort = '1' + 'a'.repeat(MIN_PASSWORD_LENGTH - 2);

      const exactlyEight = requestAdminAuthRegister('foo@example.com', passwordValid, 'Foo', 'Bar');
      expect(exactlyEight).toStrictEqual({ session: expect.any(String) });

      const verylong = requestAdminAuthRegister('bar@example.com', passwordLong, 'Foo', 'Bar');
      expect(verylong).toStrictEqual({ session: expect.any(String) });

      const seven = requestAdminAuthRegister('baz@example.com', passwordShort, 'Foo', 'Bar');
      expect(seven).toStrictEqual({ error: 'INVALID_PASSWORD', message: expect.any(String) });

      const empty = requestAdminAuthRegister('boo@example.com', '', 'Foo', 'Bar');
      expect(empty).toStrictEqual({ error: 'INVALID_PASSWORD', message: expect.any(String) });
    });

    test.skip('requestAdminAuthRegister userId increments', () => {
      requestAdminAuthRegister('foo@example.com', 'password1!', 'Foo', 'Bar') as AdminAuthRegisterResponse;
      requestAdminAuthRegister('bar@example.com', 'password1!', 'Foo', 'Bar') as AdminAuthRegisterResponse;
    });
  });

  describe('Side Effect', () => {
    let details: AdminUserDetailsResponse;

    beforeEach(() => {
      const session = (requestAdminAuthRegister('foo@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;
      details = requestAdminUserDetails(session) as AdminUserDetailsResponse;
    });

    test('user exists', () => {
      expect(details).not.toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
    });

    test('numSuccessfulLogins is 1 after registration', () => {
      expect(details).toStrictEqual({
        user: {
          userId: expect.any(Number),
          name: expect.any(String),
          email: expect.any(String),
          numSuccessfulLogins: 1,
          numFailedPasswordsSinceLastLogin: 0
        }
      });
    });
  });
});
