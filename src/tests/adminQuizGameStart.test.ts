import { AdminAuthRegisterResponse } from '../authTypes';
import { AdminQuizCreateResponse, AdminQuizQuestionCreateResponse } from '../quizTypes';
import { requestAdminAuthRegister, requestAdminQuizCreate, requestAdminQuizQuestionCreate, requestAdminQuizQuestionRemove, requestAdminQuizGameStart, requestClear, requestAdminQuizGameList, requestAdminQuizGameStatus, requestAdminQuizInfo, requestPlayerJoin } from './helper';
import { MAX_AUTOSTART_NUM, MAX_ACTIVE_GAMES } from '../gameHelper';
import { AdminQuizGameStartResponse, AdminQuizGameStatusResponse, PlayerJoinResponse } from '../gameTypes';

describe('requestAdminQuizGameStart', () => {
  const quizQuestionCreateBody = {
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

  let session1: string;
  let session2: string;
  let quizId1: number;
  let quizId2: number;
  let invalidQuizId: number;
  let questionId1: number;
  const invalidSession = 'abcdefg';

  beforeEach(() => {
    requestClear();

    session1 = (requestAdminAuthRegister('foo@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;
    quizId1 = (requestAdminQuizCreate(session1, 'quiz1', '') as AdminQuizCreateResponse).quizId;
    questionId1 = (requestAdminQuizQuestionCreate(session1, quizId1, quizQuestionCreateBody) as AdminQuizQuestionCreateResponse).questionId;

    session2 = (requestAdminAuthRegister('bar@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;
    quizId2 = (requestAdminQuizCreate(session2, 'quiz1', '') as AdminQuizCreateResponse).quizId;
    requestAdminQuizQuestionCreate(session2, quizId2, quizQuestionCreateBody);

    invalidQuizId = Math.max(quizId1, quizId2) + 1;
  });

  test('Valid data', () => {
    expect(requestAdminQuizGameStart(session1, quizId1, MAX_AUTOSTART_NUM)).toStrictEqual({ gameId: expect.any(Number) });
  });

  test('autostart works', () => {
    const gameId = (requestAdminQuizGameStart(session1, quizId1, 2) as AdminQuizGameStartResponse).gameId;

    // lobby at start
    expect((requestAdminQuizGameStatus(session1, quizId1, gameId) as AdminQuizGameStatusResponse).state).toStrictEqual('LOBBY');

    // first player still in lobby
    requestPlayerJoin(gameId, 'Alice') as PlayerJoinResponse;
    expect((requestAdminQuizGameStatus(session1, quizId1, gameId) as AdminQuizGameStatusResponse).state).toStrictEqual('LOBBY');

    // second player in countdown
    requestPlayerJoin(gameId, 'Bob') as PlayerJoinResponse;
    expect((requestAdminQuizGameStatus(session1, quizId1, gameId) as AdminQuizGameStatusResponse).state).toStrictEqual('QUESTION_COUNTDOWN');
  });

  describe('Error cases', () => {
    test('INVALID_GAME if autoStartNum >= 50', () => {
      expect(requestAdminQuizGameStart(session1, quizId1, MAX_AUTOSTART_NUM + 1)).toStrictEqual({ error: 'INVALID_GAME', message: expect.any(String) });
    });

    test('MAX_ACTIVATE_GAMES if 10 games not in END state for the given quiz', () => {
      for (let i = 0; i < MAX_ACTIVE_GAMES; ++i) {
        expect(requestAdminQuizGameStart(session1, quizId1, MAX_AUTOSTART_NUM)).toStrictEqual({ gameId: expect.any(Number) });
      }

      // last game will fail
      expect(requestAdminQuizGameStart(session1, quizId1, MAX_AUTOSTART_NUM)).toStrictEqual({ error: 'MAX_ACTIVATE_GAMES', message: expect.any(String) });
    });

    test('QUIZ_IS_EMPTY if quiz has no questions', () => {
      requestAdminQuizQuestionRemove(session1, quizId1, questionId1);

      expect(requestAdminQuizGameStart(session1, quizId1, MAX_AUTOSTART_NUM)).toStrictEqual({ error: 'QUIZ_IS_EMPTY', message: expect.any(String) });
    });

    test('UNAUTHORISED invalid session', () => {
      expect(requestAdminQuizGameStart(invalidSession, quizId1, MAX_AUTOSTART_NUM)).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
    });

    test('INVALID_QUIZ_ID if quiz id is invalid', () => {
      expect(requestAdminQuizGameStart(session1, invalidQuizId, MAX_AUTOSTART_NUM)).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
    });

    test('INVALID_QUIZ_ID if quiz is not owned by user', () => {
      expect(requestAdminQuizGameStart(session1, quizId2, MAX_AUTOSTART_NUM)).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
    });
  });

  describe('side effects', () => {
    test('side effect observed in requestAdminQuizGameList', () => {
      const gameId = (requestAdminQuizGameStart(session1, quizId1, MAX_AUTOSTART_NUM) as AdminQuizGameStartResponse).gameId;

      expect(requestAdminQuizGameList(session1, quizId1)).toStrictEqual({
        activeGames: [gameId],
        inactiveGames: []
      });
    });

    test('side effect oberved in requestAdminQuizGameStatus', () => {
      const gameId = (requestAdminQuizGameStart(session1, quizId1, MAX_AUTOSTART_NUM) as AdminQuizGameStartResponse).gameId;

      const quizInfo = requestAdminQuizInfo(session1, quizId1);

      expect(requestAdminQuizGameStatus(session1, quizId1, gameId)).toStrictEqual({
        state: 'LOBBY', // start in LOBBY
        atQuestion: 0, // atQuestion is zero when in LOBBY state
        players: [],
        metadata: quizInfo
      });
    });
  });
});
