import { AdminAuthRegisterResponse } from '../authTypes';
import { requestClear, requestAdminAuthRegister, requestAdminUserDetails } from './helper';

// requestClear before each test
beforeEach(() => {
  requestClear();
});

// test that valid data returns the correct result
describe('requestAdminUserDetails', () => {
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
    test('valid userId', () => {
      const user1 = requestAdminUserDetails(session1);
      const user2 = requestAdminUserDetails(session2);

      expect(user1).toStrictEqual({
        user: {
          userId: expect.any(Number),
          name: `${nameFirst1} ${nameLast1}`,
          email: email1,
          numSuccessfulLogins: expect.any(Number),
          numFailedPasswordsSinceLastLogin: expect.any(Number)
        }
      });

      expect(user2).toStrictEqual({
        user: {
          userId: expect.any(Number),
          name: `${nameFirst2} ${nameLast2}`,
          email: email2,
          numSuccessfulLogins: expect.any(Number),
          numFailedPasswordsSinceLastLogin: expect.any(Number)
        }
      });
    });
  });
  describe('Error Cases', () => {
    test('invalid userId', () => {
      const invalidUser = requestAdminUserDetails(invalidSession);
      expect(invalidUser).toStrictEqual({
        error: 'UNAUTHORISED',
        message: expect.any(String)
      });
    });
  });
});
