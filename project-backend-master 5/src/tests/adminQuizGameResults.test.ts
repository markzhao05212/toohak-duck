import { requestClear, requestAdminAuthRegister, requestAdminQuizCreate, requestAdminQuizQuestionCreate, requestAdminQuizInfo, requestAdminQuizGameStart, requestAdminQuizGameUpdate, requestAdminQuizGameResults, requestPlayerJoin, requestPlayerQuestionAnswer, requestAdminQuizGameStatus } from './helper';
import { AnswerOption } from '../commonTypes';
import { AdminQuizInfoResponse, AdminQuizCreateResponse } from '../quizTypes';
import { AdminQuizGameStartResponse, AdminQuizGameStatusResponse, PlayerJoinResponse } from '../gameTypes';
import { AdminAuthRegisterResponse } from '../authTypes';
import slync from 'slync';

describe('requestAdminQuizGameResults (HTTP)', () => {
  const question1Body = {
    questionBody: {
      question: 'Who is the Monarch of England?',
      timeLimit: 15,
      points: 2,
      answerOptions: [
        { answer: 'Prince Charles', correct: true, colour: '#FF0000' },
        { answer: 'Alice', correct: false, colour: '#00FF00' },
      ],
      thumbnailUrl: 'https://example.com/img.jpg',
    }
  };

  const question2Body = {
    questionBody: {
      question: 'Who is the Monarch of England?',
      timeLimit: 15,
      points: 10,
      answerOptions: [
        { answer: 'Prince Charles', correct: true, colour: '#FF0000' },
        { answer: 'Alice', correct: false, colour: '#00FF00' },
      ],
      thumbnailUrl: 'https://example.com/img.jpg',
    }
  };

  const playerName1 = 'Bob';
  const playerName2 = 'Alice';
  // const playerName3 = 'Chuck';

  let session: string;
  let quizId: number;
  let gameId: number;

  let playerId1: number;
  let playerId2: number;
  // let playerId3: number;

  const getQuestionPosition = (): number => {
    return (requestAdminQuizGameStatus(session, quizId, gameId) as AdminQuizGameStatusResponse).atQuestion;
  };

  const getCorrectAnswerId = (): number => {
    const quizInfo = requestAdminQuizInfo(session, quizId) as AdminQuizInfoResponse;

    const question = quizInfo.questions[getQuestionPosition() - 1];
    return (question.answerOptions.find(option => option.correct) as AnswerOption).answerId;
  };

  const getIncorrectAnswerId = (): number => {
    const quizInfo = requestAdminQuizInfo(session, quizId) as AdminQuizInfoResponse;

    const question = quizInfo.questions[getQuestionPosition() - 1];
    return (question.answerOptions.find(option => !option.correct) as AnswerOption).answerId;
  };

  beforeEach(() => {
    requestClear();

    // new user
    session = (requestAdminAuthRegister('host@example.com', 'password1', 'Host', 'User') as AdminAuthRegisterResponse).session;

    // new quiz
    quizId = (requestAdminQuizCreate(session, 'Sample Quiz', '') as AdminQuizCreateResponse).quizId;

    // add questions
    requestAdminQuizQuestionCreate(session, quizId, question1Body);
    requestAdminQuizQuestionCreate(session, quizId, question2Body);

    // start game
    gameId = (requestAdminQuizGameStart(session, quizId, 0) as AdminQuizGameStartResponse).gameId;

    // player joins
    playerId1 = (requestPlayerJoin(gameId, playerName1) as PlayerJoinResponse).playerId;
    playerId2 = (requestPlayerJoin(gameId, playerName2) as PlayerJoinResponse).playerId;
  });

  test('200: usersRankedByScore is sorted correctly', () => {
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'NEXT_QUESTION')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'SKIP_COUNTDOWN')).toStrictEqual({});

    // player 1 is incorrect, player 2 correct

    requestPlayerQuestionAnswer(playerId1, getQuestionPosition(), [getIncorrectAnswerId()]); // player1 incorrect

    requestPlayerQuestionAnswer(playerId2, getQuestionPosition(), [getCorrectAnswerId()]); // player 2 correct

    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_ANSWER')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_FINAL_RESULTS')).toStrictEqual({});

    const res = requestAdminQuizGameResults(session, quizId, gameId);

    expect(res).toStrictEqual({
      usersRankedByScore: [
        {
          playerName: playerName2, // player 2 wins
          score: question1Body.questionBody.points
        },
        {
          playerName: playerName1,
          score: 0
        },
      ],
      questionResults: [
        {
          questionId: expect.any(Number),
          playersCorrect: [playerName2],
          averageAnswerTime: expect.any(Number),
          percentCorrect: 50,
        },
        {
          questionId: expect.any(Number),
          playersCorrect: [],
          averageAnswerTime: 0,
          percentCorrect: 0
        }
      ],
    });
  });

  test('200: questionResults is sorted in alphabetical order', () => {
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'NEXT_QUESTION')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'SKIP_COUNTDOWN')).toStrictEqual({});

    // both correct
    const answerRes = requestPlayerQuestionAnswer(playerId1, getQuestionPosition(), [getCorrectAnswerId()]);
    expect(answerRes).toStrictEqual({});

    const answerRes2 = requestPlayerQuestionAnswer(playerId2, getQuestionPosition(), [getCorrectAnswerId()]);
    expect(answerRes2).toStrictEqual({});

    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'CLOSE_QUESTION')).toStrictEqual({});

    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_ANSWER')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_FINAL_RESULTS')).toStrictEqual({});

    const res = requestAdminQuizGameResults(session, quizId, gameId);

    // TODO what happens in a tie?
    expect(res).toStrictEqual({
      usersRankedByScore: [
        {
          playerName: playerName1,
          score: expect.any(Number) // TODO we need to score!
        },
        {
          playerName: playerName2,
          score: expect.any(Number)
        },

      ],
      questionResults: [
        {
          questionId: expect.any(Number),
          playersCorrect: [playerName2, playerName1], // Alice, Bob
          averageAnswerTime: expect.any(Number),
          percentCorrect: 100,
        },
        {
          questionId: expect.any(Number),
          playersCorrect: [],
          averageAnswerTime: 0,
          percentCorrect: 0
        }
      ],
    });
  });

  test('200: scoring is correct', () => {
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'NEXT_QUESTION')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'SKIP_COUNTDOWN')).toStrictEqual({});

    // both correct, player1 first
    requestPlayerQuestionAnswer(playerId1, getQuestionPosition(), [getCorrectAnswerId()]);
    slync(1500); // wait 1.5 seconds
    requestPlayerQuestionAnswer(playerId2, getQuestionPosition(), [getCorrectAnswerId()]);

    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'CLOSE_QUESTION')).toStrictEqual({});

    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'NEXT_QUESTION')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'SKIP_COUNTDOWN')).toStrictEqual({});

    // both correct, player2 first
    requestPlayerQuestionAnswer(playerId2, getQuestionPosition(), [getCorrectAnswerId()]);
    slync(1500); // wait 1.5 seconds
    requestPlayerQuestionAnswer(playerId1, getQuestionPosition(), [getCorrectAnswerId()]);

    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'CLOSE_QUESTION')).toStrictEqual({});
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_FINAL_RESULTS')).toStrictEqual({});

    const res = requestAdminQuizGameResults(session, quizId, gameId);

    // TODO what happens in a tie?
    expect(res).toStrictEqual({
      usersRankedByScore: [
        {
          playerName: playerName1,
          score: question1Body.questionBody.points * (1 / 2) + question2Body.questionBody.points * (1 / 1)
        },
        {
          playerName: playerName2,
          score: question1Body.questionBody.points * (1 / 1) + question2Body.questionBody.points * (1 / 2)
        },

      ],
      questionResults: [
        {
          questionId: expect.any(Number),
          playersCorrect: [playerName2, playerName1], // Alice, Bob
          averageAnswerTime: expect.any(Number),
          percentCorrect: 100,
        },
        {
          questionId: expect.any(Number),
          playersCorrect: [playerName2, playerName1],
          averageAnswerTime: expect.any(Number),
          percentCorrect: 100
        }
      ],
    });
  });

  test('400: INVALID_GAME_ID when game does not exist', () => {
    const invalidGameId = gameId + 999;
    const res = requestAdminQuizGameResults(session, quizId, invalidGameId);

    expect(res).toStrictEqual({ error: 'INVALID_GAME_ID', message: expect.any(String) });
  });

  test('400: INCOMPATIBLE_GAME_STATE when game not in FINAL_RESULTS', () => {
    // LOBBY
    expect(requestAdminQuizGameResults(session, quizId, gameId)).toStrictEqual({ error: 'INCOMPATIBLE_GAME_STATE', message: expect.any(String) });

    // COUNTDOWN
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'NEXT_QUESTION')).toStrictEqual({});
    expect(requestAdminQuizGameResults(session, quizId, gameId)).toStrictEqual({ error: 'INCOMPATIBLE_GAME_STATE', message: expect.any(String) });

    // QUESITON_OPEN
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'SKIP_COUNTDOWN')).toStrictEqual({});
    expect(requestAdminQuizGameResults(session, quizId, gameId)).toStrictEqual({ error: 'INCOMPATIBLE_GAME_STATE', message: expect.any(String) });

    // QUESTION_CLOSE
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'CLOSE_QUESTION')).toStrictEqual({});
    expect(requestAdminQuizGameResults(session, quizId, gameId)).toStrictEqual({ error: 'INCOMPATIBLE_GAME_STATE', message: expect.any(String) });

    // ANSWER_SHOW
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'GO_TO_ANSWER')).toStrictEqual({});
    expect(requestAdminQuizGameResults(session, quizId, gameId)).toStrictEqual({ error: 'INCOMPATIBLE_GAME_STATE', message: expect.any(String) });

    // END
    expect(requestAdminQuizGameUpdate(session, quizId, gameId, 'END')).toStrictEqual({});
    expect(requestAdminQuizGameResults(session, quizId, gameId)).toStrictEqual({ error: 'INCOMPATIBLE_GAME_STATE', message: expect.any(String) });
  });

  test('401: UNAUTHORISED when session is invalid', () => {
    const invalidSession = 'invalidSession';
    const res = requestAdminQuizGameResults(invalidSession, quizId, gameId);

    expect(res).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
  });

  test('403: INVALID_QUIZ_ID when user does not own quiz', () => {
    // create new session, quiz, game
    const session2 = (requestAdminAuthRegister('other@example.com', 'password1', 'Other', 'Admin') as AdminAuthRegisterResponse).session;
    const quizId2 = (requestAdminQuizCreate(session2, 'quiz2', '') as AdminQuizCreateResponse).quizId;

    requestAdminQuizQuestionCreate(session2, quizId2, question1Body);
    const gameId2 = (requestAdminQuizGameStart(session2, quizId2, 0) as AdminQuizGameStartResponse).gameId;

    // advance to final results
    requestAdminQuizGameUpdate(session2, quizId2, gameId2, 'NEXT_QUESTION');
    requestAdminQuizGameUpdate(session2, quizId2, gameId2, 'SKIP_COUNTDOWN');
    requestAdminQuizGameUpdate(session2, quizId2, gameId2, 'CLOSE_QUESTION');
    requestAdminQuizGameUpdate(session2, quizId2, gameId2, 'GO_TO_FINAL_RESULTS');

    // check for different user
    expect(requestAdminQuizGameResults(session, quizId2, gameId2)).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
  });
});
