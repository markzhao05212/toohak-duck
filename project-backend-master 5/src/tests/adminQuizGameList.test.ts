import { requestClear, requestAdminAuthRegister, requestAdminQuizCreate, requestAdminQuizGameStart, requestAdminQuizGameUpdate, requestAdminQuizGameList, requestAdminQuizQuestionCreate } from './helper';
import { ToohakError } from '../toohakError';
import { AdminQuizCreateResponse } from '../quizTypes';
import { AdminAuthRegisterResponse } from '../authTypes';
import { AdminQuizGameStartResponse } from '../gameTypes';

describe('requestAdminQuizGameList', () => {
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
  let session2: string; // owner of quiz2
  let quizId1: number; // quiz owned by user1
  let quizId2: number; // quiz owned by user2

  let invalidSession: string;
  let invalidQuizId: number;

  let gameActive1: number;
  let gameActive2: number;
  let gameEnded: number;

  beforeEach(() => {
    requestClear();

    // Register two users
    session1 = (requestAdminAuthRegister('foo@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;

    session2 = (requestAdminAuthRegister('bar@example.com', 'password1', 'Bar', 'Man') as AdminAuthRegisterResponse).session;

    // Create quizzes
    quizId1 = (requestAdminQuizCreate(session1, 'quizName1', '') as AdminQuizCreateResponse).quizId;

    requestAdminQuizQuestionCreate(session1, quizId1, questionBody1);

    quizId2 = (requestAdminQuizCreate(session2, 'quizName2', '') as AdminQuizCreateResponse).quizId;

    // Start three games for quiz1 (two remain active, one gets ended)
    gameEnded = (requestAdminQuizGameStart(session1, quizId1) as AdminQuizGameStartResponse).gameId;
    requestAdminQuizGameUpdate(session1, quizId1, gameEnded, 'END');

    gameActive1 = (requestAdminQuizGameStart(session1, quizId1) as AdminQuizGameStartResponse).gameId;

    gameActive2 = (requestAdminQuizGameStart(session1, quizId1) as AdminQuizGameStartResponse).gameId;

    invalidQuizId = quizId1 + 1;
    invalidSession = 'abcdefg';
  });
  describe('Success Cases', () => {
    test ('lists active and inactive games correctly', () => {
      const res = requestAdminQuizGameList(session1, quizId1);
      if ('error' in res) {
        throw new ToohakError(res.error, res.message);
      }
      // Expect two active and one inactive
      expect(res.activeGames.length).toBe(2);
      expect(res.inactiveGames.length).toBe(1);
      expect(res.activeGames).toEqual(expect.arrayContaining([gameActive1, gameActive2]));
      expect(res.inactiveGames).toEqual(expect.arrayContaining([gameEnded]));
    });
  });

  describe('Error Cases', () => {
    test('invalid session', () => {
      const res = requestAdminQuizGameList(invalidSession, invalidQuizId);
      expect(res).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
    });

    test('quiz does not exist', () => {
      const res = requestAdminQuizGameList(session1, invalidQuizId);
      expect(res).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
    });

    test('valid quiz but not owned by user', () => {
      const res = requestAdminQuizGameList(session1, quizId2);
      expect(res).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
    });
  });
});
