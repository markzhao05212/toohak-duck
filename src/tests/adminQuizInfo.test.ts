import { requestAdminQuizCreate, requestAdminQuizInfo, requestAdminAuthRegister, requestClear } from './helper';
import { AdminAuthRegisterResponse } from '../authTypes';
import { AdminQuizCreateResponse } from '../quizTypes';

describe('requestAdminQuizInfo', () => {
  let session1: string;
  let session2: string;
  let quizId: number;

  let invalidSession: string;
  let invalidQuizId: number;

  beforeEach(() => {
    requestClear();

    session1 = (requestAdminAuthRegister('foo@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;

    session2 = (requestAdminAuthRegister('bar@example.com', 'password1', 'Bar', 'Man') as AdminAuthRegisterResponse).session;

    quizId = (requestAdminQuizCreate(session1, 'quiz1', '') as AdminQuizCreateResponse).quizId;

    invalidSession = 'abcdefg';
    invalidQuizId = quizId + 1;
  });

  describe('Success Cases', () => {
    // successful
    test ('requestAdminQuizInfo successful', () => {
      const res = requestAdminQuizInfo(session1, quizId);
      if ('timeLastEdited' in res) {
        expect(res).toMatchObject({
          quizId: quizId,
          name: expect.any(String),
          timeCreated: expect.any(Number),
          timeLastEdited: expect.any(Number),
          numQuestions: 0,
          questions: expect.any(Object),
          timeLimit: 0,
          description: expect.any(String),
        });
      }
      if ('thumbnailUrl' in res) {
        expect(res).toMatchObject({ thumbnailUrl: expect.any(String) });
      }
    });
  });
  describe('Error Cases', () => {
    // Invalid User
    test ('Invalid user', () => {
      const response = requestAdminQuizInfo(invalidSession, quizId);
      expect(response).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
    });

    // Quiz ID does not refer to a valid quiz.
    test ('Quiz ID does not refer to a valid quiz.', () => {
      const response = requestAdminQuizInfo(session1, invalidQuizId);
      expect(response).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
    });

    // Quiz ID does not refer to a quiz that this user owns.
    test ('Quiz ID does not refer to a quiz that this user owns.', () => {
      const response = requestAdminQuizInfo(session2, quizId);
      expect(response).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
    });
  });
});
