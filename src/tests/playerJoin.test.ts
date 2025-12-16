import { AdminAuthRegisterResponse } from '../authTypes';
import { AdminQuizCreateResponse } from '../quizTypes';
import { requestAdminAuthRegister, requestAdminQuizCreate, requestAdminQuizQuestionCreate, requestAdminQuizGameStart, requestClear, requestAdminQuizGameStatus, requestPlayerJoin, requestAdminQuizGameUpdate } from './helper';
import { MAX_AUTOSTART_NUM } from '../gameHelper';
import { AdminQuizGameStartResponse } from '../gameTypes';

describe('requestPlayerJoin', () => {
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
  let quizId1: number;
  let gameId1: number;
  let invalidGameId: number;

  const playerName1 = 'player1';
  const playerName2 = 'player2';

  beforeEach(() => {
    requestClear();

    session1 = (requestAdminAuthRegister('foo@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;
    quizId1 = (requestAdminQuizCreate(session1, 'quiz1', '') as AdminQuizCreateResponse).quizId;
    requestAdminQuizQuestionCreate(session1, quizId1, quizQuestionCreateBody);

    gameId1 = (requestAdminQuizGameStart(session1, quizId1, MAX_AUTOSTART_NUM) as AdminQuizGameStartResponse).gameId;
    invalidGameId = gameId1 + 1;
  });

  test('Valid data', () => {
    expect(requestPlayerJoin(gameId1, playerName1)).toStrictEqual({ playerId: expect.any(Number) });
    expect(requestPlayerJoin(gameId1, playerName2)).toStrictEqual({ playerId: expect.any(Number) });
  });

  describe('Error cases', () => {
    test('INVALID_PLAYER_NAME if player name contains anything other than spaces and alphanumeric characters', () => {
      expect(requestPlayerJoin(gameId1, 'abc123!@#$%^')).toStrictEqual({ error: 'INVALID_PLAYER_NAME', message: expect.any(String) });
    });

    test('INVALID_PLAYER_NAME if player name is not unique', () => {
      expect(requestPlayerJoin(gameId1, playerName1)).toStrictEqual({ playerId: expect.any(Number) });
      expect(requestPlayerJoin(gameId1, playerName1)).toStrictEqual({ error: 'INVALID_PLAYER_NAME', message: expect.any(String) });
      expect(requestPlayerJoin(gameId1, playerName2)).toStrictEqual({ playerId: expect.any(Number) });
      expect(requestPlayerJoin(gameId1, playerName2)).toStrictEqual({ error: 'INVALID_PLAYER_NAME', message: expect.any(String) });
    });

    test('INVALID_GAME_ID if gameId is not valid', () => {
      expect(requestPlayerJoin(invalidGameId, playerName1)).toStrictEqual({ error: 'INVALID_GAME_ID', message: expect.any(String) });
    });

    test('INCOMPATIBLE_GAME_STATE if is not in lobby state', () => {
      requestAdminQuizGameUpdate(session1, quizId1, gameId1, 'NEXT_QUESTION');
      expect(requestPlayerJoin(gameId1, playerName1)).toStrictEqual({ error: 'INCOMPATIBLE_GAME_STATE', message: expect.any(String) });

      requestAdminQuizGameUpdate(session1, quizId1, gameId1, 'END');
      expect(requestPlayerJoin(gameId1, playerName1)).toStrictEqual({ error: 'INCOMPATIBLE_GAME_STATE', message: expect.any(String) });
    });
  });

  describe('side effects', () => {
    test('side effect observed in requestAdminQuizGameStatus', () => {
      requestPlayerJoin(gameId1, playerName1);
      requestPlayerJoin(gameId1, playerName2);

      expect(requestAdminQuizGameStatus(session1, quizId1, gameId1)).toStrictEqual({
        state: expect.any(String), // we arent testing this
        atQuestion: expect.any(Number),
        players: [playerName1, playerName2],
        metadata: expect.any(Object)
      });
    });
  });
});
