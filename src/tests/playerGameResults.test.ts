import { requestClear, requestAdminAuthRegister, requestAdminQuizCreate, requestAdminQuizQuestionCreate, requestAdminQuizInfo, requestAdminQuizGameStart, requestAdminQuizGameUpdate, requestPlayerJoin, requestPlayerQuestionAnswer, requestPlayerGameResults } from './helper';
import { AdminQuizQuestionCreateBody, AdminQuizInfoResponse, AdminQuizCreateResponse, AdminQuizQuestionCreateResponse } from '../quizTypes';
import { AdminAuthRegisterResponse } from '../authTypes';
import { AdminQuizGameStartResponse, PlayerJoinResponse } from '../gameTypes';

function baseBody(): AdminQuizQuestionCreateBody {
  return {
    questionBody: {
      question: 'Who is the Monarch of England?',
      timeLimit: 5,
      points: 5,
      answerOptions: [
        { answer: 'Prince Charles', correct: true, colour: '#FF0000' },
        { answer: 'Alice', correct: false, colour: '#00FF00' },
      ],
      thumbnailUrl: 'https://example.com/img.jpg',
    },
  };
}

function getCorrectAnswerId(quizInfo: AdminQuizInfoResponse): number {
  const firstQuestion = quizInfo.questions[0];
  const correctOption = firstQuestion.answerOptions.find(option => option.correct);

  if (!correctOption || typeof correctOption.answerId !== 'number') {
    throw new Error('Test setup error: no valid correct answer option found');
  }

  return correctOption.answerId;
}

describe('requestPlayerGameResults (HTTP)', () => {
  let session: string;
  let quizId: number;
  let gameId: number;
  let playerId: number;
  let invalidPlayerId: number;
  let correctAnswerId: number;

  beforeEach(() => {
    requestClear();

    // new user
    session = (requestAdminAuthRegister('host@example.com', 'password1', 'Host', 'User') as AdminAuthRegisterResponse).session;

    // new quiz
    quizId = (requestAdminQuizCreate(session, 'Sample Quiz', '') as AdminQuizCreateResponse).quizId;

    // add question
    requestAdminQuizQuestionCreate(session, quizId, baseBody()) as AdminQuizQuestionCreateResponse;

    // fetch quiz info to read correct answerId
    const quizInfo = requestAdminQuizInfo(session, quizId) as AdminQuizInfoResponse;
    correctAnswerId = getCorrectAnswerId(quizInfo);

    // start game
    gameId = (requestAdminQuizGameStart(session, quizId, 0) as AdminQuizGameStartResponse).gameId;

    // player joins
    playerId = (requestPlayerJoin(gameId, 'Alice') as PlayerJoinResponse).playerId;
    invalidPlayerId = playerId + 1;
  });

  test('200: returns aggregated game results in FINAL_RESULTS', () => {
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'NEXT_QUESTION')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'SKIP_COUNTDOWN')).toStrictEqual({});

    const answerRes = requestPlayerQuestionAnswer(playerId, 1, [correctAnswerId]);
    expect(answerRes).toStrictEqual({});

    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_ANSWER')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_FINAL_RESULTS')).toStrictEqual({});

    const res = requestPlayerGameResults(playerId);

    expect(res).toMatchObject({
      usersRankedByScore: [{ playerName: 'Alice', score: expect.any(Number) }],
      questionResults: [
        {
          questionId: expect.any(Number),
          playersCorrect: ['Alice'],
          averageAnswerTime: expect.any(Number),
          percentCorrect: 100,
        },
      ],
    });
  });

  test('400: INVALID_PLAYER_ID when player does not exist', () => {
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'NEXT_QUESTION')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'SKIP_COUNTDOWN')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_ANSWER')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_FINAL_RESULTS')).toStrictEqual({});

    const res = requestPlayerGameResults(invalidPlayerId);

    expect(res).toStrictEqual({ error: 'INVALID_PLAYER_ID', message: expect.any(String) });
  });

  test('400: INCOMPATIBLE_GAME_STATE when game not in FINAL_RESULTS', () => {
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'NEXT_QUESTION')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'SKIP_COUNTDOWN')).toStrictEqual({});

    const res = requestPlayerGameResults(playerId);

    expect(res).toStrictEqual({ error: 'INCOMPATIBLE_GAME_STATE', message: expect.any(String) });
  });
});
