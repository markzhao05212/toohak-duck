import { AdminAuthRegisterResponse } from '../authTypes';
import {
  requestClear,
  requestAdminAuthRegister,
  requestAdminAuthLogin,
  requestAdminUserDetails,
} from './helper';

describe('requestAdminAuthLogin (HTTP)', () => {
  const email = 'foo@example.com';
  const password = 'password1';
  let session: string;

  beforeEach(() => {
    requestClear();

    session = (requestAdminAuthRegister(email, password, 'Foo', 'Bar') as AdminAuthRegisterResponse).session;
  });

  describe('Error Cases', () => {
    // Test 1: Email address does not exist
    test('Email does not exist', () => {
      const respond = requestAdminAuthLogin(email + 'a', password);
      expect(respond).toStrictEqual({
        error: 'INVALID_CREDENTIALS',
        message: expect.any(String)
      });
    });

    // Test 2: Password is wrong and increases failed login count
    test('Incorrect password increases failed login count', () => {
      const respond = requestAdminAuthLogin(email, password + 'a');
      expect(respond).toStrictEqual({
        error: 'INVALID_CREDENTIALS',
        message: expect.any(String)
      });

      // testing side effect
      const details = requestAdminUserDetails(session);
      expect(details).toStrictEqual({
        user: {
          userId: expect.any(Number),
          name: expect.any(String),
          email: expect.any(String),
          numSuccessfulLogins: 1,
          numFailedPasswordsSinceLastLogin: 1,
        },
      });
    });
  });

  describe('Success Cases', () => {
    // Test 3: Successful login increases success count and resets failed count
    test('Successful login increases success count and resets failed login count', () => {
      // a failed attempt first
      requestAdminAuthLogin(email, password + 'a');

      // then successful login
      const respond = requestAdminAuthLogin(email, password);
      expect(respond).toStrictEqual({ session: expect.any(String) });

      const details = requestAdminUserDetails(session);
      expect(details).toStrictEqual({
        user: {
          userId: expect.any(Number),
          name: expect.any(String),
          email: expect.any(String),
          numSuccessfulLogins: 2,
          numFailedPasswordsSinceLastLogin: 0,
        },
      });
    });
  });
});
