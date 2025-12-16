import {
  requestClear,
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminQuizQuestionCreate,
  requestAdminQuizGameStart,
  requestAdminQuizGameUpdate,
  requestPlayerJoin,
  requestPlayerQuestionInfo,
  requestAdminQuizGameStatus
} from './helper';

import { AdminQuizCreateResponse, AdminQuizQuestionCreateBody, AdminQuizQuestionCreateResponse } from '../quizTypes';
import { AdminQuizGameStartResponse, AdminQuizGameStatusResponse, PlayerJoinResponse } from '../gameTypes';
import { AdminAuthRegisterResponse } from '../authTypes';

function baseBody(): AdminQuizQuestionCreateBody {
  return {
    questionBody: {
      question: 'Who is the Monarch of England?',
      timeLimit: 10,
      points: 5,
      answerOptions: [
        { answer: 'Prince Charles', correct: true },
        { answer: 'Alice', correct: false },
      ],
      thumbnailUrl: 'https://example.com/img.jpg',
    },
  };
}

beforeEach(() => requestClear());

describe('requestPlayerQuestionInfo', () => {
  let session: string;
  let quizId: number;
  let gameId: number;
  let playerId: number;
  let invalidPlayerId: number;

  const getQuestionPosition = (): number => {
    return (requestAdminQuizGameStatus(session, quizId, gameId) as AdminQuizGameStatusResponse).atQuestion;
  };

  beforeEach(() => {
    // new user
    session = (requestAdminAuthRegister('host@example.com', 'password1', 'Host', 'User') as AdminAuthRegisterResponse).session;

    // new quiz
    quizId = (requestAdminQuizCreate(session, 'Sample Quiz', '') as AdminQuizCreateResponse).quizId;

    // add question
    requestAdminQuizQuestionCreate(session, quizId, baseBody()) as AdminQuizQuestionCreateResponse;

    // start game
    gameId = (requestAdminQuizGameStart(session, quizId, 0) as AdminQuizGameStartResponse).gameId;

    // player joins
    playerId = (requestPlayerJoin(gameId, 'Alice') as PlayerJoinResponse).playerId;
    invalidPlayerId = playerId + 1;

    requestAdminQuizGameUpdate(session, quizId, gameId, 'NEXT_QUESTION');
    requestAdminQuizGameUpdate(session, quizId, gameId, 'SKIP_COUNTDOWN');
  });

  test('200: returns current question info in QUESTION_OPEN', () => {
    const info = requestPlayerQuestionInfo(playerId, getQuestionPosition());
    expect(info).toStrictEqual(
      expect.objectContaining({
        questionId: expect.any(Number),
        question: expect.any(String),
        timeLimit: expect.any(Number),
        points: expect.any(Number),
        answerOptions: expect.arrayContaining([
          expect.objectContaining({
            answerId: expect.any(Number),
            answer: expect.any(String),
            colour: expect.any(String),
            correct: expect.any(Boolean),
          }),
        ]),
      })
    );
  });

  test('400: INVALID_PLAYER_ID when player does not exist', () => {
    const res = requestPlayerQuestionInfo(invalidPlayerId, getQuestionPosition());
    expect(res).toStrictEqual({ error: 'INVALID_PLAYER_ID', message: expect.any(String) });
  });

  test('400: INVALID_POSITION when position is not current question', () => {
    const res = requestPlayerQuestionInfo(playerId, getQuestionPosition() + 1);
    expect(res).toStrictEqual({ error: 'INVALID_POSITION', message: expect.any(String) });
  });

  test('400: INVALID_POSITION when position <= 0', () => {
    const res = requestPlayerQuestionInfo(playerId, 0);
    expect(res).toStrictEqual({ error: 'INVALID_POSITION', message: expect.any(String) });
  });

  test.skip('400: INVALID_POSITION when position is not valid for the game', () => {
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'CLOSE_QUESTION')).toStrictEqual({}); // close the current question and open a new one
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'NEXT_QUESTION')).toStrictEqual({});
    requestAdminQuizGameUpdate(session, quizId, gameId, 'SKIP_COUNTDOWN');

    const thisPosition = (requestAdminQuizGameStatus(session, quizId, gameId) as AdminQuizGameStatusResponse).atQuestion;

    const res = requestPlayerQuestionInfo(playerId, thisPosition);
    expect(res).toStrictEqual({ error: 'INVALID_POSITION', message: expect.any(String) });
  });

  test('400: INCOMPATIBLE_GAME_STATE when in QUESITON_COUNTDOWN', () => {
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'CLOSE_QUESTION')).toStrictEqual({}); // close the current question and open a new one
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'NEXT_QUESTION')).toStrictEqual({});

    const res = requestPlayerQuestionInfo(playerId, getQuestionPosition());
    expect(res).toStrictEqual({ error: 'INCOMPATIBLE_GAME_STATE', message: expect.any(String) });
  });

  test('INCOMPATIBLE_GAME_STATE when in FINAL_RESULTS, END', () => {
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'CLOSE_QUESTION')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_FINAL_RESULTS')).toStrictEqual({});

    // FINAL_RESULTS
    expect(requestPlayerQuestionInfo(playerId, getQuestionPosition())).toStrictEqual({ error: 'INCOMPATIBLE_GAME_STATE', message: expect.any(String) });

    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'END')).toStrictEqual({});

    // END
    expect(requestPlayerQuestionInfo(playerId, getQuestionPosition())).toStrictEqual({ error: 'INCOMPATIBLE_GAME_STATE', message: expect.any(String) });
  });
});
