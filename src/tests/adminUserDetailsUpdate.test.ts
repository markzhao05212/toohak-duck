import { requestClear, requestAdminAuthRegister, requestAdminUserDetails, requestAdminUserDetailsUpdate } from './helper';
import { MIN_NAME_LENGTH, MAX_NAME_LENGTH } from '../authHelper';
import { AdminAuthRegisterResponse } from '../authTypes';

describe('requestAdminUserDetailsUpdate', () => {
  const email1 = 'foo@example.com';
  const password1 = 'password1';
  const nameFirst1 = 'Foo';
  const nameLast1 = 'Bar';

  const email2 = 'bar@example.com';
  const password2 = 'password2';
  const nameFirst2 = 'Bar';
  const nameLast2 = 'Man';

  let session1: string;
  let session2: string;

  const invalidSession: string = 'abcdefg';

  beforeEach(() => {
    requestClear();

    session1 = (requestAdminAuthRegister(email1, password1, nameFirst1, nameLast1) as AdminAuthRegisterResponse).session;
    session2 = (requestAdminAuthRegister(email2, password2, nameFirst2, nameLast2) as AdminAuthRegisterResponse).session;
  });

  describe('Success Cases', () => {
    // test that valid data update returns the correct result with other unchanged
    test('first and last name update', () => {
      const newNameFirst1 = 'Fool';
      const newNameLast2 = 'Poo';

      expect(requestAdminUserDetailsUpdate(session1, email1, newNameFirst1, nameLast1)).toStrictEqual({});
      expect(requestAdminUserDetailsUpdate(session2, email2, nameFirst2, newNameLast2)).toStrictEqual({});

      const update1 = requestAdminUserDetails(session1);

      expect(update1).toStrictEqual({
        user: {
          userId: expect.any(Number),
          name: `${newNameFirst1} ${nameLast1}`,
          email: email1,
          numSuccessfulLogins: expect.any(Number),
          numFailedPasswordsSinceLastLogin: expect.any(Number)
        }
      });

      const update2 = requestAdminUserDetails(session2);
      expect(update2).toStrictEqual({
        user: {
          userId: expect.any(Number),
          name: `${nameFirst2} ${newNameLast2}`,
          email: email2,
          numSuccessfulLogins: expect.any(Number),
          numFailedPasswordsSinceLastLogin: expect.any(Number)
        }
      });
    });

    // test that valid email update returns the correct result with other unchanged
    test('valid email address update', () => {
      const newEmail1 = 'fool@example.com';

      expect(requestAdminUserDetailsUpdate(session1, newEmail1, nameFirst1, nameLast1)).toStrictEqual({});

      const update1 = requestAdminUserDetails(session1);

      expect(update1).toStrictEqual({
        user: {
          userId: expect.any(Number),
          name: `${nameFirst1} ${nameLast1}`,
          email: newEmail1,
          numSuccessfulLogins: expect.any(Number),
          numFailedPasswordsSinceLastLogin: expect.any(Number)
        }
      });
    });
  });

  describe('Error Cases', () => {
    // error test for invalid userID input
    test('unauthrorised user ID input', () => {
      const update = requestAdminUserDetailsUpdate(invalidSession, email1, nameFirst1, nameLast1);
      expect(update).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
    });

    // error test for invalid email format input
    test('worng email format input', () => {
      const updateEmail = requestAdminUserDetailsUpdate(session1, 'fooexamplecom', nameFirst1, nameLast1);
      expect(updateEmail).toStrictEqual({ error: 'INVALID_EMAIL', message: expect.any(String) });
    });

    // error test for unique email input
    test('non-unique email input', () => {
      const updateEmail = requestAdminUserDetailsUpdate(session1, email2, nameFirst1, nameLast1);

      expect(updateEmail).toStrictEqual({ error: 'INVALID_EMAIL', message: expect.any(String) });
    });

    // error test for invalid first and last name characters
    test('invalid name characters', () => {
      const first = requestAdminUserDetailsUpdate(session1, email1, 'Foo@!$&', nameLast1);
      expect(first).toStrictEqual({ error: 'INVALID_FIRST_NAME', message: expect.any(String) });

      const last = requestAdminUserDetailsUpdate(session1, email1, nameFirst1, 'Bar*(!@#$!$@');
      expect(last).toStrictEqual({ error: 'INVALID_LAST_NAME', message: expect.any(String) });
    });

    test('invalid name length', () => {
      // TODO import name length constants
      const firstNameTooShort = requestAdminUserDetailsUpdate(session1, email1, 'a'.repeat(MIN_NAME_LENGTH - 1), nameLast1);
      expect(firstNameTooShort).toStrictEqual({ error: 'INVALID_FIRST_NAME', message: expect.any(String) });

      const firstNameTooLong = requestAdminUserDetailsUpdate(session1, email1, 'a'.repeat(MAX_NAME_LENGTH) + 1, nameLast1);
      expect(firstNameTooLong).toStrictEqual({ error: 'INVALID_FIRST_NAME', message: expect.any(String) });

      const lastNameTooShort = requestAdminUserDetailsUpdate(session1, email1, nameLast1, 'a'.repeat(MIN_NAME_LENGTH - 1));
      expect(lastNameTooShort).toStrictEqual({ error: 'INVALID_LAST_NAME', message: expect.any(String) });

      const lastNameTooLong = requestAdminUserDetailsUpdate(session1, email1, nameFirst1, 'a'.repeat(MAX_NAME_LENGTH + 1));
      expect(lastNameTooLong).toStrictEqual({ error: 'INVALID_LAST_NAME', message: expect.any(String) });
    });
  });
});
