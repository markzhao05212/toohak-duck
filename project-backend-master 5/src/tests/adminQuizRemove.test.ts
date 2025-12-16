import { requestClear, requestAdminAuthRegister, requestAdminQuizCreate, requestAdminQuizRemove, requestAdminQuizList, requestAdminQuizInfo, requestAdminQuizQuestionCreate, requestAdminQuizGameStart } from './helper';
import { AdminAuthRegisterResponse } from '../authTypes';
import { AdminQuizCreateResponse, AdminQuizInfoResponse, AdminQuizListResponse, AdminQuizQuestionCreateResponse } from '../quizTypes';
import { AdminQuizGameStartResponse } from '../gameTypes';

beforeEach(() => {
  requestClear();
});

describe('requestAdminQuizRemove', () => {
  const questionBody = {
    questionBody: {
      question: 'Who is the Monarch of England?',
      timeLimit: 4,
      points: 5,
      answerOptions: [
        { answer: 'Prince Charles', correct: true },
        { answer: 'Alice', correct: false },
      ],
      thumbnailUrl: 'https://example.com/img.jpg',
    },
  };

  const quizName1 = 'quiz1';
  const quizName2 = 'quiz2';
  const quizName3 = 'quiz3';

  let session1: string;
  let session2: string;
  let quizId1: number; // owned by user 1
  let quizId2: number; // owned by user 2
  let quizId3: number; // owned by user 3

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
    invalidSession = 'invalid';
  });

  describe.each([false, true])('Success Cases', (v2: boolean) => {
    test('Successful removal return type', () => {
      const responseRemoveQuiz1 = requestAdminQuizRemove(session1, quizId1, v2);
      expect(responseRemoveQuiz1).toStrictEqual({});

      const responseRemoveQuiz2 = requestAdminQuizRemove(session2, quizId2, v2);
      expect(responseRemoveQuiz2).toStrictEqual({});
    });
  });

  describe.each([false, true])('Error Cases', (v2: boolean) => {
    // Test 1: Invalid session
    test('Session is not a valid user', () => {
      const responseNegative = requestAdminQuizRemove(invalidSession, quizId1, v2);
      expect(responseNegative).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
    });

    // Test 2: QuizId does not exist
    test('Quiz ID does not refer to a valid quiz', () => {
      const responseNegative = requestAdminQuizRemove(session1, invalidQuizId, v2);
      expect(responseNegative).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
    });

    // Test 3: QuizId exists but does not match the user
    test('Quiz ID does not refer to a quiz that this user owns', () => {
      const response = requestAdminQuizRemove(session1, quizId2, v2);
      expect(response).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
    });

    // Test 4: Validate the success path and subsequent idempotency
    test('Quiz cannot be removed twice', () => {
      const responseCorrect = requestAdminQuizRemove(session1, quizId1);
      expect(responseCorrect).toStrictEqual({});

      const again = requestAdminQuizRemove(session1, quizId1);
      expect(again).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
    });
  });

  test('v2 active game cannot exist', () => {
    requestAdminQuizQuestionCreate(session1, quizId1, questionBody) as AdminQuizQuestionCreateResponse;
    requestAdminQuizGameStart(session1, quizId1, 0) as AdminQuizGameStartResponse; // will be in lobby state

    expect(requestAdminQuizRemove(session1, quizId1, true)).toStrictEqual({ error: 'ACTIVE_GAME_EXISTS', message: expect.any(String) });
  });

  test('v1 active game can exist', () => {
    requestAdminQuizQuestionCreate(session1, quizId1, questionBody) as AdminQuizQuestionCreateResponse;
    requestAdminQuizGameStart(session1, quizId1, 0) as AdminQuizGameStartResponse; // will be in lobby state

    expect(requestAdminQuizRemove(session1, quizId1, false)).toStrictEqual({});
  });

  describe('Side Effects', () => {
    test('requestAdminQuizInfo observes side effect', () => {
      requestAdminQuizRemove(session1, quizId1);

      const info = requestAdminQuizInfo(session1, quizId1) as AdminQuizInfoResponse;
      expect(info).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
    });

    test('requestAdminQuizList observes side effect', () => {
      // only one remaining quiz
      requestAdminQuizRemove(session2, quizId3);

      const list1 = requestAdminQuizList(session2) as AdminQuizListResponse;
      expect(list1).toStrictEqual({
        quizzes: [
          {
            quizId: quizId2,
            name: quizName2
          }
        ]
      });

      // no remaining qujizzes
      requestAdminQuizRemove(session2, quizId2);

      const list2 = requestAdminQuizList(session2) as AdminQuizListResponse;
      expect(list2).toStrictEqual({ quizzes: [] });
    });
  });
});
