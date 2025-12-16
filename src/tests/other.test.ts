import { requestClear, requestAdminAuthRegister, requestAdminUserDetails, requestAdminQuizCreate, requestAdminQuizInfo } from './helper';
import { AdminAuthRegisterResponse } from '../authTypes';
import { AdminQuizCreateResponse } from '../quizTypes';

describe('requestClear', () => {
  test('clears users after requestAdminAuthRegister', () => {
    requestClear(); // requestClear depends on requestClear :(

    const auth = requestAdminAuthRegister('foo@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse;

    requestClear();

    expect(requestAdminUserDetails(auth.session)).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
  });

  test('clears quizzes after requestAdminQuizCreate', () => {
    const auth = requestAdminAuthRegister('foo@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse;

    const quiz = requestAdminQuizCreate(auth.session, 'quiz1', '') as AdminQuizCreateResponse;

    requestClear();

    expect(requestAdminQuizInfo(auth.session, quiz.quizId)).toStrictEqual({ error: expect.any(String), message: expect.any(String) });
  });

  test('clears sessions after login', () => {
    requestAdminAuthRegister('foo@example.com', 'password1', 'Foo', 'Bar');

    requestClear();
  });
});
