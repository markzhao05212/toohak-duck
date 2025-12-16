import { requestClear, requestAdminAuthRegister, requestAdminQuizCreate, requestAdminQuizQuestionCreate, requestAdminQuizGameStart, requestAdminQuizGameStatus, requestPlayerJoin } from './helper';
import { AdminQuizCreateResponse, AdminQuizQuestionCreateResponse } from '../quizTypes';
import { AdminQuizGameStartResponse, AdminQuizGameStatusResponse, PlayerJoinResponse } from '../gameTypes';
import { AdminAuthRegisterResponse } from '../authTypes';

describe('requestAdminQuizGameStatus', () => {
  const questionBody1 = {
    questionBody: {
      question: 'Who is the Monarch of England?',
      timeLimit: 5,
      points: 5,
      answerOptions: [
        { answer: 'Prince Charles', correct: true },
        { answer: 'Alice', correct: false },
      ],
      thumbnailUrl: 'https://example.com/img.jpg',
    },
  };

  let session1: string; // owner of quiz1
  let session2: string; // another user
  let quizId1: number; // quiz owned by user1
  let gameId1: number; // game for quiz1

  let invalidSession: string;
  let invalidQuizId: number;
  let invalidGameId: number;

  beforeEach(() => {
    requestClear();

    session1 = (requestAdminAuthRegister('foo@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;
    session2 = (requestAdminAuthRegister('bar@example.com', 'password1', 'Bar', 'Man') as AdminAuthRegisterResponse).session;

    quizId1 = (requestAdminQuizCreate(session1, 'quizName1', '') as AdminQuizCreateResponse).quizId;

    requestAdminQuizQuestionCreate(session1, quizId1, questionBody1) as AdminQuizQuestionCreateResponse;

    gameId1 = (requestAdminQuizGameStart(session1, quizId1, 0) as AdminQuizGameStartResponse).gameId;

    invalidQuizId = quizId1 + 1;
    invalidGameId = gameId1 + 1;
    invalidSession = 'abcdefg';
  });

  describe('Success Cases', () => {
    test('returns current status and metadata', () => {
      const res = requestAdminQuizGameStatus(session1, quizId1, gameId1) as AdminQuizGameStatusResponse;

      expect(res).toMatchObject({
        state: 'LOBBY',
        atQuestion: 0,
        players: [],
        metadata: {
          quizId: quizId1,
          name: 'quizName1',
          numQuestions: 1,
          questions: expect.any(Object)
        }
      });

      expect(res.metadata.questions.length).toBe(1);
    });

    test('players are returned sorted by name', () => {
      requestPlayerJoin(gameId1, 'Bob') as PlayerJoinResponse;
      expect(requestPlayerJoin(gameId1, 'Alice')).toStrictEqual({ playerId: expect.any(Number) });

      const res = requestAdminQuizGameStatus(session1, quizId1, gameId1) as AdminQuizGameStatusResponse;

      expect(res.players).toEqual(['Alice', 'Bob']);
    });
  });

  describe('Error Cases', () => {
    test('invalid session', () => {
      const res = requestAdminQuizGameStatus(invalidSession, quizId1, gameId1);
      expect(res).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
    });

    test('quiz does not exist', () => {
      const res = requestAdminQuizGameStatus(session1, invalidQuizId, gameId1);
      // Current implementation validates game first, so returns INVALID_GAME_ID
      expect(res).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
    });

    test('valid quiz but not owned by user', () => {
      const res = requestAdminQuizGameStatus(session2, quizId1, gameId1);
      // When game exists but user does not own, INVALID_QUIZ is returned
      expect(res).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
    });

    test('invalid game id', () => {
      const res = requestAdminQuizGameStatus(session1, quizId1, invalidGameId);
      expect(res).toStrictEqual({ error: 'INVALID_GAME_ID', message: expect.any(String) });
    });
  });
});
