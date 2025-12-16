import { AdminAuthRegisterResponse } from '../authTypes';
import { AdminQuizCreateResponse } from '../quizTypes';
import { requestAdminAuthRegister, requestAdminQuizCreate, requestAdminQuizQuestionCreate, requestAdminQuizGameStart, requestClear, requestAdminQuizGameUpdate, requestAdminQuizGameStatus } from './helper';
import { COUNTDOWN_TIME_MS, MAX_AUTOSTART_NUM } from '../gameHelper';
import { AdminQuizGameStartResponse, AdminQuizGameStatusResponse, GameState } from '../gameTypes';
import slync from 'slync';

describe('requestAdminQuizGameUpdate', () => {
  const quizQuestionCreateBody = {
    questionBody: {
      question: 'Who is the Monarch of England?',
      timeLimit: 1, // small time limit for testing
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
  let quizId1_2: number; // quiz owned by user1
  let quizId2: number;
  let gameId1: number;
  let gameId2: number;

  const invalidSession: string = 'abcdefg';
  let invalidQuizId: number;
  let invalidGameId: number;

  beforeEach(() => {
    requestClear();

    session1 = (requestAdminAuthRegister('foo@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;
    quizId1 = (requestAdminQuizCreate(session1, 'quiz1', '') as AdminQuizCreateResponse).quizId;
    quizId1_2 = (requestAdminQuizCreate(session1, 'quiz12', '') as AdminQuizCreateResponse).quizId;

    // add 2 questions to quiz1
    requestAdminQuizQuestionCreate(session1, quizId1, quizQuestionCreateBody);
    // requestAdminQuizQuestionCreate(session1, quizId1, quizQuestionCreateBody);

    requestAdminQuizQuestionCreate(session1, quizId1_2, quizQuestionCreateBody);

    session2 = (requestAdminAuthRegister('bar@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;
    quizId2 = (requestAdminQuizCreate(session2, 'quiz2', '') as AdminQuizCreateResponse).quizId;
    requestAdminQuizQuestionCreate(session2, quizId2, quizQuestionCreateBody);

    gameId1 = (requestAdminQuizGameStart(session1, quizId1, MAX_AUTOSTART_NUM) as AdminQuizGameStartResponse).gameId;
    gameId2 = (requestAdminQuizGameStart(session2, quizId2, MAX_AUTOSTART_NUM) as AdminQuizGameStartResponse).gameId;

    invalidQuizId = Math.max(quizId1, quizId1_2, quizId2) + 1;
    invalidGameId = Math.max(gameId1, gameId2) + 1;
  });

  describe('Success cases', () => {
    test('Valid data', () => {
      for (const action of ['NEXT_QUESTION', 'SKIP_COUNTDOWN', 'GO_TO_ANSWER', 'GO_TO_FINAL_RESULTS', 'END']) {
        expect(requestAdminQuizGameUpdate(session1, quizId1, gameId1, action)).toStrictEqual({});
      }
    });
  });

  describe('Error cases', () => {
    test('INVALID_GAME_ID if gameId is not valid', () => {
      expect(requestAdminQuizGameUpdate(session1, quizId1, invalidGameId, 'END')).toStrictEqual({ error: 'INVALID_GAME_ID', message: expect.any(String) });
    });

    test('INVALID_GAME_ID if game does not refer to the quiz', () => {
      expect(requestAdminQuizGameUpdate(session1, quizId1_2, gameId1, 'END')).toStrictEqual({ error: 'INVALID_GAME_ID', message: expect.any(String) });
    });

    test('UNAUTHORISED if session is not valid', () => {
      expect(requestAdminQuizGameUpdate(invalidSession, quizId1, gameId1, 'END')).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
    });

    test('INVALID_QUIZ_ID if quizid is not valid', () => {
      expect(requestAdminQuizGameUpdate(session1, invalidQuizId, gameId1, 'END')).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
    });

    test('INVALID_QUIZ_ID if quizid refers to quiz not owned by user', () => {
      // quizId must match gameId
      expect(requestAdminQuizGameUpdate(session1, quizId2, gameId2, 'END')).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
    });

    test('INVALID_ACTIION if the action is not valid', () => {
      expect(requestAdminQuizGameUpdate(session1, quizId1, gameId1, '')).toStrictEqual({ error: 'INVALID_ACTION', message: expect.any(String) });
    });
    test('INCOMPATIBLE_GAME_STATE if the state transition does not exist', () => {
      // lobby straight to SKIP_COUNTDOWN
      expect(requestAdminQuizGameUpdate(session1, quizId1, gameId1, 'SKIP_COUNTDOWN')).toStrictEqual({ error: 'INCOMPATIBLE_GAME_STATE', message: expect.any(String) });

      // final results from lobby
      expect(requestAdminQuizGameUpdate(session1, quizId1, gameId1, 'GO_TO_FINAL_RESULTS')).toStrictEqual({ error: 'INCOMPATIBLE_GAME_STATE', message: expect.any(String) });

      // TODO maybe add more transitions here
    });
  });

  describe('side effects', () => {
    test('state change observed in requestAdminQuizGameStatus', () => {
      requestAdminQuizGameUpdate(session1, quizId1, gameId1, 'END');
      expect(requestAdminQuizGameStatus(session1, quizId1, gameId1)).toStrictEqual({
        state: GameState.END,
        atQuestion: expect.any(Number),
        players: [],
        metadata: expect.any(Object)
      });
    });

    test('actions affect atQuestion', () => {
      const gameStatusLobby = requestAdminQuizGameStatus(session1, quizId1, gameId1) as AdminQuizGameStatusResponse;

      // NEXT_QUESTION increments atQuestion
      requestAdminQuizGameUpdate(session1, quizId1, gameId1, 'NEXT_QUESTION');
      expect(requestAdminQuizGameStatus(session1, quizId1, gameId1)).toStrictEqual({
        state: GameState.QUESTION_COUNTDOWN,
        atQuestion: gameStatusLobby.atQuestion + 1,
        players: [],
        metadata: expect.any(Object)
      });

      // GO_TO_FINAL_RESULTS sets atQuestion = 0
      requestAdminQuizGameUpdate(session1, quizId1, gameId1, 'SKIP_COUNTDOWN');
      requestAdminQuizGameUpdate(session1, quizId1, gameId1, 'GO_TO_ANSWER');
      requestAdminQuizGameUpdate(session1, quizId1, gameId1, 'GO_TO_FINAL_RESULTS');

      expect(requestAdminQuizGameStatus(session1, quizId1, gameId1)).toStrictEqual({
        state: GameState.FINAL_RESULTS,
        atQuestion: 0,
        players: [],
        metadata: expect.any(Object)
      });

      // END sets questionAt = 0
      requestAdminQuizGameUpdate(session2, quizId2, gameId2, 'NEXT_QUESTION');
      requestAdminQuizGameUpdate(session2, quizId2, gameId2, 'END');
      expect(requestAdminQuizGameStatus(session2, quizId2, gameId2)).toStrictEqual({
        state: GameState.END,
        atQuestion: 0,
        players: [],
        metadata: expect.any(Object)
      });
    });

    test('QUESTION_COUNTDOWN -> QUESTION_OPEN after 3 seconds', () => {
      const timerBuffer = 100;

      requestAdminQuizGameUpdate(session1, quizId1, gameId1, 'NEXT_QUESTION');
      slync(COUNTDOWN_TIME_MS - timerBuffer);

      expect(requestAdminQuizGameStatus(session1, quizId1, gameId1)).toStrictEqual({
        state: GameState.QUESTION_COUNTDOWN,
        atQuestion: 1,
        players: [],
        metadata: expect.any(Object)
      });

      slync(timerBuffer * 2); // should be open now
      expect(requestAdminQuizGameStatus(session1, quizId1, gameId1)).toStrictEqual({
        state: GameState.QUESTION_OPEN,
        atQuestion: 1,
        players: [],
        metadata: expect.any(Object)
      });
    });

    test('QUESTION_OPEN -> QUESTION_CLOSE after specified duration', () => {
      const questionTimeMS = quizQuestionCreateBody.questionBody.timeLimit * 1000;

      const timerBuffer = 100;

      requestAdminQuizGameUpdate(session1, quizId1, gameId1, 'NEXT_QUESTION');
      requestAdminQuizGameUpdate(session1, quizId1, gameId1, 'SKIP_COUNTDOWN');

      slync(questionTimeMS - timerBuffer);

      expect(requestAdminQuizGameStatus(session1, quizId1, gameId1)).toStrictEqual({
        state: GameState.QUESTION_OPEN,
        atQuestion: 1,
        players: [],
        metadata: expect.any(Object)
      });

      slync(timerBuffer * 2); // should be close now
      expect(requestAdminQuizGameStatus(session1, quizId1, gameId1)).toStrictEqual({
        state: GameState.QUESTION_CLOSE,
        atQuestion: 1,
        players: [],
        metadata: expect.any(Object)
      });
    });
  });
});
