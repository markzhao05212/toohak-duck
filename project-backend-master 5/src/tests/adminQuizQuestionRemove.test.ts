import { AdminQuizCreateResponse, AdminQuizInfoResponse, AdminQuizQuestionCreateResponse } from '../quizTypes';
import { requestClear, requestAdminAuthRegister, requestAdminQuizCreate, requestAdminQuizQuestionCreate, requestAdminQuizQuestionRemove, requestAdminQuizInfo, requestAdminQuizGameStart } from './helper';
import { AdminAuthRegisterResponse } from '../authTypes';
import { AdminQuizGameStartResponse } from '../gameTypes';

describe('DELETE /v1/admin/quiz/:quizid/question/:questionid', () => {
  let session1: string;
  let session2: string;

  let quizId: number;
  let quizId2: number;

  let questionId: number;
  let questionId2: number;

  let invalidQuestionId: number;
  let invalidQuizId: number;
  const invalidSession = 'invalid-session-token';

  beforeEach(() => {
    requestClear();
    session1 = (requestAdminAuthRegister('foo@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;

    session2 = (requestAdminAuthRegister('bar@example.com', 'password1', 'Bar', 'Man') as AdminAuthRegisterResponse).session;
    // Create quizzes
    quizId = (requestAdminQuizCreate(session1, 'Test Quiz', 'A test quiz') as AdminQuizCreateResponse).quizId;
    quizId2 = (requestAdminQuizCreate(session2, 'Test Quiz', 'A test quiz') as AdminQuizCreateResponse).quizId;

    invalidQuizId = Math.max(quizId, quizId2) + 1;

    // Create questions for both quizzes
    const questionBody = {
      questionBody: {
        question: 'What is 2+2?',
        timeLimit: 30,
        points: 5,
        answerOptions: [
          { answer: '4', correct: true },
          { answer: '5', correct: false }
        ],
        thumbnailUrl: 'http://example.com/image.jpg'
      }
    };

    questionId = (requestAdminQuizQuestionCreate(session1, quizId, questionBody) as AdminQuizQuestionCreateResponse).questionId;
    questionId2 = (requestAdminQuizQuestionCreate(session2, quizId2, questionBody) as AdminQuizQuestionCreateResponse).questionId;

    invalidQuestionId = Math.max(questionId, questionId2) + 1;
  });

  describe.each([false, true])('Success Cases', (v2: boolean) => {
    test('successfully delete question', () => {
      const result = requestAdminQuizQuestionRemove(session1, quizId, questionId, v2);
      expect(result).toStrictEqual({});

      const info = requestAdminQuizInfo(session1, quizId) as AdminQuizInfoResponse;
      expect(info.numQuestions).toStrictEqual(0);
      expect(info.questions.length).toStrictEqual(0);
    });
  });

  describe.each([false, true])('Error Cases', (v2: boolean) => {
    test('invalid session - unauthorised', () => {
      const result = requestAdminQuizQuestionRemove(invalidSession, quizId, questionId, v2);
      expect(result).toStrictEqual({
        error: 'UNAUTHORISED',
        message: expect.any(String)
      });
    });

    test('invalid quiz ID', () => {
      const result = requestAdminQuizQuestionRemove(session1, invalidQuizId, questionId, v2);
      expect(result).toStrictEqual({
        error: 'INVALID_QUIZ_ID',
        message: expect.any(String)
      });
    });

    test('invalid question ID', () => {
      const result = requestAdminQuizQuestionRemove(session1, quizId, invalidQuestionId, v2);
      expect(result).toStrictEqual({
        error: 'INVALID_QUESTION_ID',
        message: expect.any(String)
      });
    });

    test('correct question ID and quiz ID but wrong session - user does not own quiz', () => {
      const result = requestAdminQuizQuestionRemove(session1, quizId2, questionId2, v2);
      expect(result).toStrictEqual({
        error: 'INVALID_QUIZ_ID',
        message: expect.any(String)
      });
    });

    test('delete same question twice', () => {
      // First delete
      const result1 = requestAdminQuizQuestionRemove(session1, quizId, questionId, v2);
      expect(result1).toStrictEqual({});

      const info = requestAdminQuizInfo(session1, quizId) as AdminQuizInfoResponse;
      expect(info.numQuestions).toStrictEqual(0);
      expect(info.questions.length).toStrictEqual(0);

      // Second delete - should fail
      const result2 = requestAdminQuizQuestionRemove(session1, quizId, questionId, v2);
      expect(result2).toStrictEqual({
        error: 'INVALID_QUESTION_ID',
        message: expect.any(String)
      });
    });

    test('delete a question once only', () => {
      const result = requestAdminQuizQuestionRemove(session1, quizId, questionId);
      expect(result).toStrictEqual({});

      const info = requestAdminQuizInfo(session1, quizId) as AdminQuizInfoResponse;
      expect(info.numQuestions).toStrictEqual(0);
      expect(info.questions.length).toStrictEqual(0);
    });
  });

  test('v2 active game cannot exist', () => {
    requestAdminQuizGameStart(session1, quizId, 0) as AdminQuizGameStartResponse; // will be in lobby state

    expect(requestAdminQuizQuestionRemove(session1, quizId, questionId, true)).toStrictEqual({ error: 'ACTIVE_GAME_EXISTS', message: expect.any(String) });
  });

  test('v1 active game can exist', () => {
    requestAdminQuizGameStart(session1, quizId, 0) as AdminQuizGameStartResponse; // will be in lobby state

    expect(requestAdminQuizQuestionRemove(session1, quizId, questionId, false)).toStrictEqual({});
  });
});
