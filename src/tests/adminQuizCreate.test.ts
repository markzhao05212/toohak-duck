import { requestClear, requestAdminAuthRegister, requestAdminQuizCreate, requestAdminQuizInfo } from './helper';
import { MIN_QUIZ_NAME_LENGTH, MAX_QUIZ_NAME_LENGTH, MAX_DESCRIPTION_LENGTH } from '../quizHelper';
import { AdminAuthRegisterResponse } from '../authTypes';
import { AdminQuizCreateResponse } from '../quizTypes';

describe('requestAdminQuizCreate', () => {
  let session1: string;
  let session2: string;

  beforeEach(() => {
    requestClear();

    session1 = (requestAdminAuthRegister('foo@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;
    session2 = (requestAdminAuthRegister('bar@example.com', 'password1', 'Bar', 'Man') as AdminAuthRegisterResponse).session;
  });

  describe('Success Cases', () => {
    test('requestAdminQuizCreate valid data', () => {
      const response = requestAdminQuizCreate(session1, 'my quiz', 'description');

      expect(response).toStrictEqual({ quizId: expect.any(Number) });
    });
  });
  describe('Error Cases', () => {
    test ('requestAdminQuizCreate unauthorised', () => {
      const userDoesNotExist = requestAdminQuizCreate(session2 + 1, 'my quiz', 'description');

      expect(userDoesNotExist).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
    });

    test ('requestAdminQuizCreate quiz name invalid characters ', () => {
      const uppercase = requestAdminQuizCreate(session1, 'AAAAAAAAAA', '');
      expect(uppercase).toStrictEqual({ quizId: expect.any(Number) });

      const lowercase = requestAdminQuizCreate(session1, 'aaaaaaaaaa', '');
      expect(lowercase).toStrictEqual({ quizId: expect.any(Number) });

      const space = requestAdminQuizCreate(session1, '          ', '');
      expect(space).toStrictEqual({ quizId: expect.any(Number) });

      const symbols = requestAdminQuizCreate(session1, 'aA1!@#$%^&&*(', '');
      expect(symbols).toStrictEqual({ error: 'INVALID_QUIZ_NAME', message: expect.any(String) });
    });

    test ('requestAdminQuizCreate quiz name invalid length', () => {
      const tooShort = requestAdminQuizCreate(session1, 'a'.repeat(MIN_QUIZ_NAME_LENGTH - 1), '');
      expect(tooShort).toStrictEqual({ error: 'INVALID_QUIZ_NAME', message: expect.any(String) });

      const tooLong = requestAdminQuizCreate(session1, 'a'.repeat(MAX_QUIZ_NAME_LENGTH + 1), '');
      expect(tooLong).toStrictEqual({ error: 'INVALID_QUIZ_NAME', message: expect.any(String) });

      const lowerBound = requestAdminQuizCreate(session1, 'a'.repeat(MIN_QUIZ_NAME_LENGTH), '');
      expect(lowerBound).toStrictEqual({ quizId: expect.any(Number) });

      const upperBound = requestAdminQuizCreate(session1, 'a'.repeat(MAX_QUIZ_NAME_LENGTH), '');
      expect(upperBound).toStrictEqual({ quizId: expect.any(Number) });
    });

    test ('requestAdminQuizCreate duplicate quiz name', () => {
      requestAdminQuizCreate(session1, 'quiz1', '');

      const duplicateSameUser = requestAdminQuizCreate(session1, 'quiz1', 'description');
      expect(duplicateSameUser).toStrictEqual({ error: 'DUPLICATE_QUIZ_NAME', message: expect.any(String) });

      const duplicateDifferentUser = requestAdminQuizCreate(session2, 'quiz1', '');
      expect(duplicateDifferentUser).toStrictEqual({ quizId: expect.any(Number) });
    });

    test ('requestAdminQuizCreate description invalid length', () => {
      const response = requestAdminQuizCreate(session1, 'quiz1', '0'.repeat(MAX_DESCRIPTION_LENGTH + 1)); // TODO import QUIZ_DESCRIPTION_MAX_LENGTH for black box testing
      expect(response).toStrictEqual({ error: 'INVALID_DESCRIPTION', message: expect.any(String) });
    });

    test('side effect', () => {
      const quizId = (requestAdminQuizCreate(session1, 'AAAAAAAAAA', '') as AdminQuizCreateResponse).quizId;

      expect(requestAdminQuizInfo(session1, quizId)).toStrictEqual({
        quizId: quizId,
        name: 'AAAAAAAAAA',
        timeCreated: Math.floor(Date.now() / 1000),
        timeLastEdited: Math.floor(Date.now() / 1000),
        numQuestions: 0,
        questions: expect.any(Object),
        timeLimit: 0,
        description: ''
      });
    });
  });
});
