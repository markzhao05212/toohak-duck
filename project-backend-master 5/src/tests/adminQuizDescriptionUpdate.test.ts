import { requestAdminQuizCreate, requestAdminQuizDescriptionUpdate, requestAdminAuthRegister, requestAdminQuizInfo, requestClear } from './helper';
import { AdminAuthRegisterResponse } from '../authTypes';
import { AdminQuizCreateResponse, AdminQuizInfoResponse } from '../quizTypes';
import slync from 'slync';

describe('requestAdminQuizDescriptionUpdate', () => {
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

    invalidQuizId = quizId + 1;
    invalidSession = 'abcdefg';
  });

  describe('Success Cases', () => {
    // successful
    test ('requestAdminQuizDescriptionUpdate successful', () => {
      const response = requestAdminQuizDescriptionUpdate(session1, quizId, 'newDescription');
      expect(response).toStrictEqual({});
    });
  });
  describe('Error Cases', () => {
    // Invalid User
    test ('Invalid user', () => {
      const response = requestAdminQuizDescriptionUpdate(invalidSession, quizId, 'newDescription');
      expect(response).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
    });

    // Quiz ID does not refer to a valid quiz.
    test ('Quiz ID does not refer to a valid quiz.', () => {
      const response = requestAdminQuizDescriptionUpdate(session1, invalidQuizId, 'newDescription');
      expect(response).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
    });

    // Quiz ID does not refer to a quiz that this user owns.
    test ('Quiz ID does not refer to a quiz that this user owns.', () => {
      const response = requestAdminQuizDescriptionUpdate(session2, quizId, 'newDescription');
      expect(response).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
    });

    // Description is more than 100 characters in length.
    test ('Description is more than 100 characters in length.', () => {
      const falseDesciption = 'a'.repeat(101); // TODO import QUIZ_DESCRIPTION_LENGTH_MAX for blackbox

      const response = requestAdminQuizDescriptionUpdate(session1, quizId, falseDesciption);
      expect(response).toStrictEqual({ error: 'INVALID_DESCRIPTION', message: expect.any(String) });
    });
  });
  describe('Side Cases', () => {
    test('side effect', () => {
      const before = requestAdminQuizInfo(session1, quizId) as AdminQuizInfoResponse;

      slync(1500); // a bit over a second

      requestAdminQuizDescriptionUpdate(session1, quizId, 'newDescription');

      const response = requestAdminQuizInfo(session1, quizId) as AdminQuizInfoResponse;

      expect(response).toMatchObject({
        quizId: quizId,
        name: expect.any(String),
        timeCreated: before.timeCreated,
        description: 'newDescription',
      });

      expect(response.timeLastEdited).toBeGreaterThan(response.timeCreated);
    });
  });
});
