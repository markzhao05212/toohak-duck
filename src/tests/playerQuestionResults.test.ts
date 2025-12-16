import { requestClear, requestAdminAuthRegister, requestAdminQuizCreate, requestAdminQuizQuestionCreate, requestAdminQuizGameStart, requestAdminQuizGameUpdate, requestAdminQuizInfo, requestPlayerJoin, requestPlayerQuestionAnswer, requestPlayerQuestionResults, requestAdminQuizGameStatus } from './helper';
import { AdminQuizCreateResponse, AdminQuizInfoResponse } from '../quizTypes';
import { AdminQuizGameStartResponse, AdminQuizGameStatusResponse, PlayerJoinResponse } from '../gameTypes';
import { AdminAuthRegisterResponse } from '../authTypes';

beforeEach(() => {
  requestClear();
});

describe('requestPlayerQuestionResults (HTTP)', () => {
  const playerName = 'Alice';

  let session: string;
  let quizId: number;
  let gameId: number;
  let playerId: number;
  let correctAnswerId: number;
  let quizInfo: AdminQuizInfoResponse;

  const getQuestionPosition = (): number => {
    return (requestAdminQuizGameStatus(session, quizId, gameId) as AdminQuizGameStatusResponse).atQuestion;
  };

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

  beforeEach(() => {
    // new user
    session = (requestAdminAuthRegister('host@example.com', 'password1', 'Host', 'User') as AdminAuthRegisterResponse).session;

    // new quiz
    quizId = (requestAdminQuizCreate(session, 'Sample Quiz', '') as AdminQuizCreateResponse).quizId;

    // add question
    requestAdminQuizQuestionCreate(session, quizId, questionBody1);
    requestAdminQuizQuestionCreate(session, quizId, questionBody1);

    // fetch quiz info to get answer ids
    quizInfo = requestAdminQuizInfo(session, quizId) as AdminQuizInfoResponse;
    const firstQuestion = quizInfo.questions[0];
    const correctOption = firstQuestion.answerOptions.find(option => option.correct);

    if (!correctOption) {
      throw new Error('No correct answer option in test setup');
    }
    correctAnswerId = correctOption.answerId;

    // start game
    gameId = (requestAdminQuizGameStart(session, quizId, 0) as AdminQuizGameStartResponse).gameId;

    // player joins
    playerId = (requestPlayerJoin(gameId, playerName) as PlayerJoinResponse).playerId;

    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'NEXT_QUESTION')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'SKIP_COUNTDOWN')).toStrictEqual({});
  });

  test('200: returns results for question in ANSWER_SHOW', () => {
    expect(requestPlayerQuestionAnswer(playerId, getQuestionPosition(), [correctAnswerId])).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_ANSWER')).toStrictEqual({});

    const res = requestPlayerQuestionResults(playerId, getQuestionPosition());

    expect(res).toStrictEqual({
      questionId: expect.any(Number),
      playersCorrect: [playerName],
      averageAnswerTime: expect.any(Number),
      percentCorrect: 100,
    });
  });

  test('averageAnswerTime is zero when no one answers', () => {
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_ANSWER')).toStrictEqual({});

    const res = requestPlayerQuestionResults(playerId, getQuestionPosition());
    expect(res).toStrictEqual({
      questionId: expect.any(Number),
      playersCorrect: [],
      averageAnswerTime: 0,
      percentCorrect: 0,
    });
  });

  test('tried all answer options', () => {
    const answerIds = quizInfo.questions[getQuestionPosition() - 1].answerOptions.map(opt => opt.answerId);

    requestPlayerQuestionAnswer(playerId, getQuestionPosition(), answerIds);

    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_ANSWER')).toStrictEqual({});

    const res = requestPlayerQuestionResults(playerId, getQuestionPosition());
    expect(res).toStrictEqual({
      questionId: expect.any(Number),
      playersCorrect: [],
      averageAnswerTime: 0,
      percentCorrect: 0,
    });
  });

  test('400: INVALID_PLAYER_ID when player does not exist', () => {
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_ANSWER')).toStrictEqual({});

    const res = requestPlayerQuestionResults(playerId + 1, getQuestionPosition());

    expect(res).toStrictEqual({ error: 'INVALID_PLAYER_ID', message: expect.any(String) });
  });

  test('400: INVALID_POSITION when position is invalid for game', () => {
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_ANSWER')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'NEXT_QUESTION')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'SKIP_COUNTDOWN')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_ANSWER')).toStrictEqual({});

    const res = requestPlayerQuestionResults(playerId, getQuestionPosition() + 1);

    expect(res).toStrictEqual({ error: 'INVALID_POSITION', message: expect.any(String) });
  });

  test('400: INVALID_POSITION when game is not currently on the question', () => {
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_ANSWER')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'NEXT_QUESTION')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'SKIP_COUNTDOWN')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_ANSWER')).toStrictEqual({});

    const res = requestPlayerQuestionResults(playerId, getQuestionPosition() - 1);

    expect(res).toStrictEqual({ error: 'INVALID_POSITION', message: expect.any(String) });
  });

  test('400: INCOMPATIBLE_GAME_STATE when not in ANSWER_SHOW', () => {
    const res = requestPlayerQuestionResults(playerId, getQuestionPosition());

    expect(res).toStrictEqual({ error: 'INCOMPATIBLE_GAME_STATE', message: expect.any(String) });

    requestAdminQuizGameUpdate(session, quizId, gameId, 'QUESTION_CLOSE');
    expect(res).toStrictEqual({ error: 'INCOMPATIBLE_GAME_STATE', message: expect.any(String) });

    requestAdminQuizGameUpdate(session, quizId, gameId, 'END');
    expect(res).toStrictEqual({ error: 'INCOMPATIBLE_GAME_STATE', message: expect.any(String) });
  });
});
