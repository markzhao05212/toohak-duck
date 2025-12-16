import {
  requestClear,
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminQuizQuestionCreate,
  requestAdminQuizGameStart,
  requestAdminQuizGameUpdate,
  requestPlayerJoin,
  requestPlayerQuestionAnswer,
  requestAdminQuizInfo,
  requestAdminQuizGameStatus,
  requestPlayerQuestionResults
} from './helper';

import { AdminAuthRegisterResponse } from '../authTypes';
import { AdminQuizQuestionCreateBody, AdminQuizInfoResponse, AdminQuizCreateResponse, AdminQuizQuestionCreateResponse } from '../quizTypes';
import { AdminQuizGameStatusResponse, AdminQuizGameStartResponse, PlayerJoinResponse } from '../gameTypes';

function baseBody(): AdminQuizQuestionCreateBody {
  return {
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
}

beforeEach(() => {
  requestClear();
});

describe('requestPlayerQuestionAnswer (HTTP)', () => {
  let session: string;
  let quizId: number;
  let gameId: number;
  let playerId: number;
  let answerIds: number[]; // all answerIds for the question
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

    const quizInfo = requestAdminQuizInfo(session, quizId) as AdminQuizInfoResponse;
    answerIds = quizInfo.questions[0].answerOptions.map(opt => opt.answerId);

    // advance to QUESTION_OPEN
    requestAdminQuizGameUpdate(session, quizId, gameId, 'NEXT_QUESTION');
    requestAdminQuizGameUpdate(session, quizId, gameId, 'SKIP_COUNTDOWN');
  });

  test('200: player answers in QUESTION_OPEN (success)', () => {
    const ok = requestPlayerQuestionAnswer(playerId, getQuestionPosition(), [answerIds[0]]);
    expect(ok).toStrictEqual({});
  });

  test('200: player can resubmit while question is OPEN', () => {
    const first = requestPlayerQuestionAnswer(playerId, getQuestionPosition(), [answerIds[0]]);
    expect(first).toStrictEqual({});

    const second = requestPlayerQuestionAnswer(playerId, getQuestionPosition(), [answerIds[1]]);
    expect(second).toStrictEqual({});
  });

  test('400: INVALID_PLAYER_ID when player does not exist', () => {
    const res = requestPlayerQuestionAnswer(invalidPlayerId, getQuestionPosition(), [answerIds[0]]);
    expect(res).toStrictEqual({
      error: 'INVALID_PLAYER_ID',
      message: expect.any(String),
    });
  });

  test('400: INVALID_POSITION when questionPosition is 0', () => {
    const res = requestPlayerQuestionAnswer(playerId, 0, [answerIds[0]]);
    expect(res).toStrictEqual({
      error: 'INVALID_POSITION',
      message: expect.any(String),
    });
  });

  test('400: INVALID_POSITION when answering a non-current question', () => {
    const res = requestPlayerQuestionAnswer(playerId, getQuestionPosition() + 1, [answerIds[0]]);
    expect(res).toStrictEqual({
      error: 'INVALID_POSITION',
      message: expect.any(String),
    });
  });

  test('400: INCOMPATIBLE_GAME_STATE when not in QUESTION_OPEN', () => {
    requestAdminQuizGameUpdate(session, quizId, gameId, 'CLOSE_QUESTION');

    const res = requestPlayerQuestionAnswer(playerId, getQuestionPosition(), [answerIds[0]]);
    expect(res).toStrictEqual({
      error: 'INCOMPATIBLE_GAME_STATE',
      message: expect.any(String),
    });
  });

  test('400: INVALID_ANSWER_IDS when selecting non-existing answer id', () => {
    const invalidAnswerId = Math.max(...answerIds) + 1;
    const res = requestPlayerQuestionAnswer(playerId, getQuestionPosition(), [invalidAnswerId]);
    expect(res).toStrictEqual({
      error: 'INVALID_ANSWER_IDS',
      message: expect.any(String),
    });
  });

  test('400: INVALID_ANSWER_IDS when duplicate ids provided', () => {
    const res = requestPlayerQuestionAnswer(playerId, getQuestionPosition(), [answerIds[0], answerIds[0]]);
    expect(res).toStrictEqual({
      error: 'INVALID_ANSWER_IDS',
      message: expect.any(String),
    });
  });

  test('400: INVALID_ANSWER_IDS when less than 1 answer id submitted', () => {
    const res = requestPlayerQuestionAnswer(playerId, getQuestionPosition(), []);
    expect(res).toStrictEqual({
      error: 'INVALID_ANSWER_IDS',
      message: expect.any(String),
    });
  });

  test.skip('side effects observed in playerQuestionResults', () => {
    const ok = requestPlayerQuestionAnswer(playerId, getQuestionPosition(), [answerIds[0]]);
    expect(ok).toStrictEqual({});

    requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_ANSWER');

    expect(requestPlayerQuestionResults(playerId, getQuestionPosition())).toStrictEqual({
      questionId: expect.any(Number),
      playersCorrect: ['Alice'],
      averageAnswerTime: expect.any(Number),
      percentCorrect: 100
    });
  });
});
