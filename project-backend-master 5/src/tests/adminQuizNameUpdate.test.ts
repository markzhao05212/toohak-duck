import { requestAdminAuthRegister, requestAdminQuizCreate, requestAdminQuizNameUpdate, requestAdminQuizInfo, requestAdminQuizList, requestClear } from './helper';
// import { requestAdminQuizList } from './helper'
import { MAX_QUIZ_NAME_LENGTH, MIN_QUIZ_NAME_LENGTH } from '../quizHelper';
import { AdminAuthRegisterResponse } from '../authTypes';
import { AdminQuizCreateResponse, AdminQuizInfoResponse, AdminQuizListResponse } from '../quizTypes';
import { EmptyObject } from '../commonTypes';
import slync from 'slync';

describe('requestAdminQuizNameUpdate', () => {
  const quizName1 = 'quiz1';
  const quizName2 = 'quiz2';
  const quizName3 = 'quiz3';

  let session1: string;
  let session2: string;
  let quizId1: number; // owned by user 1
  let quizId2: number; // owned by user 2
  let quizId3: number; // owned by user 2

  let invalidSession: string;
  let invalidQuizId: number;

  beforeEach(() => {
    requestClear();

    session1 = (requestAdminAuthRegister('foo@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;

    session2 = (requestAdminAuthRegister('bar@example.com', 'password1', 'Bar', 'Man') as AdminAuthRegisterResponse).session;

    quizId1 = (requestAdminQuizCreate(session1, quizName1, '') as AdminQuizCreateResponse).quizId;
    quizId2 = (requestAdminQuizCreate(session2, quizName2, '') as AdminQuizCreateResponse).quizId;
    quizId3 = (requestAdminQuizCreate(session2, quizName3, '') as AdminQuizCreateResponse).quizId;

    invalidQuizId = Math.max(quizId1, quizId2, quizId3) + 1; // we dont know that they increment due to black box testing
    invalidSession = 'abcdefg';
  });

  describe('Success Cases', () => {
    // successful
    test ('requestAdminQuizNameUpdate return type successful', () => {
      const response = requestAdminQuizNameUpdate(session1, quizId1, 'newName');
      expect(response).toStrictEqual({});
    });
  });
  describe('Error Cases', () => {
    // Invalid User
    test ('Invalid user', () => {
      const response = requestAdminQuizNameUpdate(invalidSession, quizId1, 'newName');
      expect(response).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
    });

    // Quiz ID does not refer to a valid quiz.
    test ('Quiz ID does not refer to a valid quiz.', () => {
      const response = requestAdminQuizNameUpdate(session2, invalidQuizId, 'newName');
      expect(response).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
    });

    // Quiz ID does not refer to a quiz that this user owns.
    test ('Quiz ID does not refer to a quiz that this user owns.', () => {
      const response = requestAdminQuizNameUpdate(session1, quizId2, 'newName');
      expect(response).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
    });

    // Name contains invalid characters.
    test ('Name contains invalid characters.', () => {
      const response = requestAdminQuizNameUpdate(session1, quizId1, 'å∂ƒ©˙∆˚¬…æ“™π£ˆøπ“æ÷≥');
      expect(response).toStrictEqual({ error: 'INVALID_QUIZ_NAME', message: expect.any(String) });
    });

    // Name is either less than 3 characters long or more than 30 characters long.
    test ('Name is less than 3 characters long', () => {
      const response = requestAdminQuizNameUpdate(session1, quizId1, 'a'.repeat(MIN_QUIZ_NAME_LENGTH - 1)); // TODO import QUIZ_NAME_LENGTH_MIN
      expect(response).toStrictEqual({ error: 'INVALID_QUIZ_NAME', message: expect.any(String) });
    });

    test ('Name is longer than 30 characters long', () => {
      const response = requestAdminQuizNameUpdate(session1, quizId1, 'a'.repeat(MAX_QUIZ_NAME_LENGTH + 1)); // TODO import QUIZ_NAME_LENGTH_MAX
      expect(response).toStrictEqual({ error: 'INVALID_QUIZ_NAME', message: expect.any(String) });
    });

    // Name is already used by the current logged in user for another quiz.
    test ('Name is already used by the current logged in user for another quiz.', () => {
      const response = requestAdminQuizNameUpdate(session2, quizId3, quizName2);
      expect(response).toStrictEqual({ error: 'DUPLICATE_QUIZ_NAME', message: expect.any(String) });
    });
  });

  describe('Side Effects', () => {
    test('requestAdminQuizNameUpdate changes timeLastEdited', () => {
      const before = requestAdminQuizInfo(session1, quizId1) as AdminQuizInfoResponse;
      slync(1500);

      requestAdminQuizNameUpdate(session1, quizId1, 'newName');

      const response = requestAdminQuizInfo(session1, quizId1) as AdminQuizInfoResponse;

      expect(response).toMatchObject({
        quizId: quizId1,
        name: expect.any(String), // we are testing this below. this test is only for the timeLastEdited
        timeCreated: before.timeCreated,
        timeLastEdited: expect.any(Number),
        description: expect.any(String),
      });

      expect(response.timeLastEdited).toBeGreaterThan(before.timeLastEdited);
    });

    test('side effect observed in requestAdminQuizInfo', () => {
      requestAdminQuizNameUpdate(session1, quizId1, 'newName');

      const response = requestAdminQuizInfo(session1, quizId1) as AdminQuizInfoResponse;

      expect(response).toMatchObject({
        quizId: quizId1,
        name: 'newName',
        timeCreated: expect.any(Number),
        timeLastEdited: expect.any(Number),
        description: expect.any(String),
      });
    });

    test('side effect observed in requestAdminQuizList', () => {
      requestAdminQuizNameUpdate(session1, quizId1, 'newName') as EmptyObject;

      const response = requestAdminQuizList(session1) as AdminQuizListResponse;

      expect(response).toStrictEqual({
        quizzes: [
          {
            quizId: quizId1,
            name: 'newName'
          }
        ]
      });
    });
  });
});
