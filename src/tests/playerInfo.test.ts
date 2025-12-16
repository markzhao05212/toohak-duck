import { requestClear, requestAdminAuthRegister, requestAdminQuizCreate, requestAdminQuizQuestionCreate, requestAdminQuizGameStart, requestPlayerJoin, requestPlayerInfo, requestAdminQuizGameUpdate, requestAdminQuizGameStatus } from './helper';
import { AdminQuizGameStartResponse, AdminQuizGameStatusResponse, PlayerJoinResponse } from '../gameTypes';
import { AdminAuthRegisterResponse } from '../authTypes';
import { AdminQuizCreateResponse } from '../quizTypes';

describe('TESTING THE PLAYER INFO', () => {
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
  let quizId2: number;
  let gameId1: number;
  let gameId2: number;
  let playerId1: number;
  let playerId2: number;
  let invalidPlayerId: number;

  const getGame1Status = (): AdminQuizGameStatusResponse => {
    return requestAdminQuizGameStatus(session1, quizId1, gameId1) as AdminQuizGameStatusResponse;
  };

  // const getGame2Status = (): AdminQuizGameStatusResponse => {
  //   return requestAdminQuizGameStatus(session1, quizId1, gameId1) as AdminQuizGameStatusResponse;
  // };

  beforeEach(() => {
    requestClear();

    // first game
    session1 = (requestAdminAuthRegister('foo@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;
    quizId1 = (requestAdminQuizCreate(session1, 'quiz1', '') as AdminQuizCreateResponse).quizId;

    // 2 questions
    requestAdminQuizQuestionCreate(session1, quizId1, quizQuestionCreateBody);
    requestAdminQuizQuestionCreate(session1, quizId1, quizQuestionCreateBody);

    gameId1 = (requestAdminQuizGameStart(session1, quizId1, 0) as AdminQuizGameStartResponse).gameId;
    playerId1 = (requestPlayerJoin(gameId1, 'Alice') as PlayerJoinResponse).playerId;

    // seconds game
    session2 = (requestAdminAuthRegister('foo@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;
    quizId2 = (requestAdminQuizCreate(session2, 'quiz1', '') as AdminQuizCreateResponse).quizId;

    // 2 questions
    requestAdminQuizQuestionCreate(session2, quizId2, quizQuestionCreateBody);
    requestAdminQuizQuestionCreate(session2, quizId2, quizQuestionCreateBody);

    gameId2 = (requestAdminQuizGameStart(session2, quizId2, 0) as AdminQuizGameStartResponse).gameId;
    playerId2 = (requestPlayerJoin(gameId2, 'Bob') as PlayerJoinResponse).playerId;

    invalidPlayerId = Math.max(playerId1, playerId2) + 1;
  });

  test('INVALID_PLAYER_ID', () => {
    expect(requestPlayerInfo(invalidPlayerId)).toStrictEqual({ error: 'INVALID_PLAYER_ID', message: expect.any(String) });
  });

  test('same as requestAdminQuizGameStatus', () => {
    const expectReflection = () => {
      const status = getGame1Status();
      expect(requestPlayerInfo(playerId1)).toStrictEqual({
        state: status.state,
        numQuestions: status.metadata.numQuestions,
        atQuestion: status.atQuestion
      });
    };

    expectReflection();

    for (const action of ['NEXT_QUESTION', 'SKIP_COUNTDOWN', 'CLOSE_QUESTION', 'GO_TO_ANSWER', 'NEXT_QUESTION', 'SKIP_COUNTDOWN', 'CLOSE_QUESTION', 'GO_TO_FINAL_RESULTS', 'END']) {
      requestAdminQuizGameUpdate(session1, quizId1, gameId1, action);

      expectReflection();
    };
  });
});
