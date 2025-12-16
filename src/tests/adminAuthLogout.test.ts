import { AdminAuthRegisterResponse } from '../authTypes';
import { requestClear, requestAdminAuthRegister, requestAdminAuthLogout } from './helper';

describe('requestAdminAuthLogout', () => {
  let session1: string;
  let session2: string;
  const invalidSession: string = 'abcdefg';

  beforeEach(() => {
    requestClear();

    session1 = (requestAdminAuthRegister('foo@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;
    session2 = (requestAdminAuthRegister('bar@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;
  });

  test('logout correctly', () => {
    expect(requestAdminAuthLogout(session1)).toStrictEqual({});
    expect(requestAdminAuthLogout(session2)).toStrictEqual({});
  });

  test('cannot logout more than once', () => {
    expect(requestAdminAuthLogout(session1)).toStrictEqual({});
    expect(requestAdminAuthLogout(session1)).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
  });

  test('invalid session token', () => {
    expect(requestAdminAuthLogout(invalidSession)).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
  });
});
