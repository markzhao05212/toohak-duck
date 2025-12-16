import { requestClear, requestAdminAuthRegister, requestAdminQuizCreate, requestAdminQuizList } from './helper';
import { AdminAuthRegisterResponse } from '../authTypes';

describe('requestAdminQuizList', () => {
  const quizName1 = 'quiz1';
  const quizName2 = 'quiz2';

  let session1: string; // has two quizzes
  let session2: string; // has no quizzes
  let quizId1: number; // belong to user1
  let quizId2: number; // belong to user2

  beforeEach(() => {
    requestClear();

    session1 = (requestAdminAuthRegister('foo@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;

    session2 = (requestAdminAuthRegister('bar@example.com', 'password1', 'Bar', 'Man') as AdminAuthRegisterResponse).session;

    const quiz1 = requestAdminQuizCreate(session1, quizName1, '');
    if ('quizId' in quiz1) {
      quizId1 = quiz1.quizId;
    }

    const quiz2 = requestAdminQuizCreate(session1, quizName2, '');
    if ('quizId' in quiz2) {
      quizId2 = quiz2.quizId;
    }
  });

  // Test 1: Invalid userId
  test('userId is not a valid user', () => {
    const responseNegative = requestAdminQuizList('invalid');
    expect(responseNegative).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
  });

  // Test 2: Return empty list when user has no quizzes
  test('empty list when the user has no quizzes', () => {
    const response = requestAdminQuizList(session2);
    expect(response).toStrictEqual({ quizzes: [] });
  });

  // Test 3: Lists multiple quizzes for a user
  test('lists multiple quizzes', () => {
    const response = requestAdminQuizList(session1);
    expect(response).toStrictEqual({
      quizzes: [
        {
          quizId: quizId1,
          name: quizName1
        },
        {
          quizId: quizId2,
          name: quizName2
        }
      ]
    });
  });
});
