import { AdminAuthRegisterResponse } from '../authTypes';
import {
  requestClear,
  requestAdminAuthRegister,
  requestAdminAuthLogin,
  requestAdminUserPasswordUpdate,
} from './helper';

describe('requestAdminUserPasswordUpdate (HTTP)', () => {
  let session: string;

  const email = 'foo@example.com';
  const oldPassword = 'password1';

  beforeEach(() => {
    requestClear();

    session = (requestAdminAuthRegister(email, oldPassword, 'Foo', 'Bar') as AdminAuthRegisterResponse).session;
  });

  describe('Success Cases', () => {
    // Test 1.1: Successful password update
    test('Password changed successfully', () => {
      const res = requestAdminUserPasswordUpdate(session, oldPassword, oldPassword + '!');
      expect(res).toStrictEqual({});
    });

    // Test 1.2: Password changed successfully and reflected in login
    test('Password changed successfully and reflected in login', () => {
      const newPassword = oldPassword + '!';
      // 1) change password
      expect(requestAdminUserPasswordUpdate(session, oldPassword, newPassword)).toStrictEqual({});

      // 2) old password login fails
      const oldPwdLogin = requestAdminAuthLogin(email, oldPassword);
      expect(oldPwdLogin).toStrictEqual({
        error: 'INVALID_CREDENTIALS',
        message: expect.any(String),
      });

      // 3) new password login succeeds
      const newPwdLogin = requestAdminAuthLogin(email, newPassword);
      expect(newPwdLogin).toStrictEqual({ session: expect.any(String) });
    });
  });

  describe('Error Cases', () => {
    // Test 2: Invalid userId
    test('Unauthorised userId', () => {
      const respond = requestAdminUserPasswordUpdate(session + 'x', oldPassword, oldPassword + '!');
      expect(respond).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
    });

    // Test 3: Wrong old password
    test('Old password is not the correct old password', () => {
      const respond = requestAdminUserPasswordUpdate(session, oldPassword + '!', oldPassword + '!!');
      expect(respond).toStrictEqual({ error: 'INVALID_OLD_PASSWORD', message: expect.any(String) });
    });

    // Test 4: Old and new password are exactly identical
    test('Old password and new password match exactly', () => {
      const respond = requestAdminUserPasswordUpdate(session, oldPassword, oldPassword);
      expect(respond).toStrictEqual({ error: 'INVALID_NEW_PASSWORD', message: expect.any(String) });
    });

    // Test 5.1: New password has been used before
    test('New password has already been used before by this user', () => {
      const newPassword = oldPassword + '!';

      // change to a new password successfully
      expect(requestAdminUserPasswordUpdate(session, oldPassword, newPassword)).toStrictEqual({});
      // change back
      const respond = requestAdminUserPasswordUpdate(session, newPassword, oldPassword);
      expect(respond).toStrictEqual({ error: 'INVALID_NEW_PASSWORD', message: expect.any(String) });
    });

    // Test 5.2: New password has been used before (multiple times changes test)
    test('New password has already been used before by this user(multiple times changes)', () => {
      const password1 = oldPassword + '!';
      const password2 = password1 + '!';
      const password3 = password2 + '!';

      // change first time
      expect(requestAdminUserPasswordUpdate(session, oldPassword, password1)).toStrictEqual({});
      // change second time
      expect(requestAdminUserPasswordUpdate(session, password1, password2)).toStrictEqual({});
      // change third time
      expect(requestAdminUserPasswordUpdate(session, password2, password3)).toStrictEqual({});
      // change back
      const respond = requestAdminUserPasswordUpdate(session, password3, password1);

      expect(respond).toStrictEqual({ error: 'INVALID_NEW_PASSWORD', message: expect.any(String) });
    });

    // Test 6: New password is shorter than 8 characters
    test('New Password is less than 8 characters', () => {
      const respond = requestAdminUserPasswordUpdate(session, oldPassword, 'short1');
      expect(respond).toStrictEqual({ error: 'INVALID_NEW_PASSWORD', message: expect.any(String) });
    });

    // Test 7: New password dose not contain number or letter
    test('New Password does not contain at least one number and at least one letter', () => {
      // no number
      const notNumber = requestAdminUserPasswordUpdate(session, oldPassword, 'abcdefgh');
      expect(notNumber).toStrictEqual({ error: 'INVALID_NEW_PASSWORD', message: expect.any(String) });
      // no letter
      const notletter = requestAdminUserPasswordUpdate(session, oldPassword, '12345678');
      expect(notletter).toStrictEqual({ error: 'INVALID_NEW_PASSWORD', message: expect.any(String) });
    });
  });
});
