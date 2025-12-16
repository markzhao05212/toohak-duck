import { requestClear, requestAdminAuthRegister, requestAdminQuizCreate, requestAdminQuizQuestionCreate, requestAdminQuizInfo } from './helper';
import { MIN_QUESTION_NAME_LENGTH, MAX_QUESTION_NAME_LENGTH, MIN_POINTS, MAX_POINTS, MIN_QUESTION_TIME, MAX_TOTAL_TIME, MAX_ANSWER_LENGTH, MIN_ANSWER_LENGTH, ANSWER_COLOURS } from '../quizHelper';
import { AdminQuizCreateResponse, AdminQuizInfoResponse, AdminQuizQuestionCreateBody } from '../quizTypes';
import { AdminAuthRegisterResponse } from '../authTypes';

beforeEach(() => {
  requestClear();
});

function baseBody(): AdminQuizQuestionCreateBody {
  return {
    questionBody: {
      question: 'Who is the Monarch of England?',
      timeLimit: 4,
      points: 5,
      answerOptions: [
        { answer: 'Prince Charles', correct: true },
        { answer: 'Alice', correct: false },
      ],
      thumbnailUrl: 'https://example.com/img.jpg',
    },
  };
}

let session: string;
let quizId: number;
let invalidQuizId: number;
const invalidSession: string = 'abcdefg';

beforeEach(() => {
  session = (requestAdminAuthRegister('foo@example.com', 'password1!', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;

  quizId = (requestAdminQuizCreate(session, 'Sample Quiz', '') as AdminQuizCreateResponse).quizId;

  invalidQuizId = quizId + 1;
});

describe('requestAdminQuizQuestionCreate Test', () => {
  // 401 UNAUTHORISED (invalid user)
  test('UNAUTHORISED: invalid user', () => {
    const requestBody = baseBody();
    const res = requestAdminQuizQuestionCreate(invalidSession, quizId, requestBody);
    expect(res).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
  });

  // 403 INVALID_QUIZ_ID(user is not the owner)
  test('INVALID_QUIZ_ID: quiz not owned by user', () => {
    const otherUserRegistration = requestAdminAuthRegister('bar@example.com', 'password1!', 'Baz', 'Qux');

    if (!('session' in otherUserRegistration)) {
      return;
    }

    const otherUserQuiz = requestAdminQuizCreate(otherUserRegistration.session, 'B Quiz', '');
    const otherUserQuizId = (otherUserQuiz as { quizId: number }).quizId;

    const res = requestAdminQuizQuestionCreate(session, otherUserQuizId, baseBody());
    expect(res).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
  });

  // 403 INVALID_QUIZ_ID (quiz not exist)
  test('INVALID_QUIZ_ID: quiz does not exist', () => {
    // after requestClear() we create exactly one quiz, +1 is guaranteed nonexistent here
    const res = requestAdminQuizQuestionCreate(session, invalidQuizId, baseBody());
    expect(res).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
  });

  // INVALID_QUESTION (question character <5 or >50)
  test('INVALID_QUESTION: question too short', () => {
    const body: AdminQuizQuestionCreateBody = { questionBody: { ...baseBody().questionBody, question: 'a'.repeat(MIN_QUESTION_NAME_LENGTH - 1) } };
    const res = requestAdminQuizQuestionCreate(session, quizId, body);
    expect(res).toStrictEqual({ error: 'INVALID_QUESTION', message: expect.any(String) });
  });

  test('INVALID_QUESTION: question too long', () => {
    const body: AdminQuizQuestionCreateBody = { questionBody: { ...baseBody().questionBody, question: 'a'.repeat(MAX_QUESTION_NAME_LENGTH + 1) } };
    const res = requestAdminQuizQuestionCreate(session, quizId, body);
    expect(res).toStrictEqual({ error: 'INVALID_QUESTION', message: expect.any(String) });
  });

  // 400 INVALID_QUESTION(points >10 or <1)
  test('INVALID_QUESTION: points > 10', () => {
    const body: AdminQuizQuestionCreateBody = { questionBody: { ...baseBody().questionBody, points: MAX_POINTS + 1 } };
    const res = requestAdminQuizQuestionCreate(session, quizId, body);
    expect(res).toStrictEqual({ error: 'INVALID_QUESTION', message: expect.any(String) });
  });

  test('INVALID_QUESTION: points < 1', () => {
    const body: AdminQuizQuestionCreateBody = { questionBody: { ...baseBody().questionBody, points: MIN_POINTS - 1 } };
    const res = requestAdminQuizQuestionCreate(session, quizId, body);
    expect(res).toStrictEqual({ error: 'INVALID_QUESTION', message: expect.any(String) });
  });

  // 400 INVALID_ANSWERS (number of answers out of range)
  test('INVALID_ANSWERS: fewer than 2 answers', () => {
    const body: AdminQuizQuestionCreateBody = {
      questionBody: {
        ...baseBody().questionBody,
        answerOptions: [{ answer: 'OnlyOne', correct: true }],
      },
    };
    const res = requestAdminQuizQuestionCreate(session, quizId, body);
    expect(res).toStrictEqual({ error: 'INVALID_ANSWERS', message: expect.any(String) });
  });

  test('INVALID_ANSWERS: greater than 6 answers', () => {
    const body: AdminQuizQuestionCreateBody = {
      questionBody: {
        ...baseBody().questionBody,
        answerOptions: [
          { answer: 'A', correct: true },
          { answer: 'B', correct: false },
          { answer: 'C', correct: false },
          { answer: 'D', correct: false },
          { answer: 'E', correct: false },
          { answer: 'F', correct: false },
          { answer: 'G', correct: false },
        ],
      },
    };
    const res = requestAdminQuizQuestionCreate(session, quizId, body);
    expect(res).toStrictEqual({ error: 'INVALID_ANSWERS', message: expect.any(String) });
  });

  // 400 INVALID_ANSWERS (answer length <1 or >30)
  test('INVALID_ANSWERS: answer text > 30 chars', () => {
    const body: AdminQuizQuestionCreateBody = {
      questionBody: {
        ...baseBody().questionBody,
        answerOptions: [
          { answer: 'a'.repeat(MAX_ANSWER_LENGTH + 1), correct: true },
          { answer: 'OK', correct: false },
        ],
      },
    };
    const res = requestAdminQuizQuestionCreate(session, quizId, body);
    expect(res).toStrictEqual({ error: 'INVALID_ANSWERS', message: expect.any(String) });
  });

  test('INVALID_ANSWERS: answer text < 1 char', () => {
    const body: AdminQuizQuestionCreateBody = {
      questionBody: {
        ...baseBody().questionBody,
        answerOptions: [
          { answer: 'a'.repeat(MIN_ANSWER_LENGTH - 1), correct: true },
          { answer: 'OK', correct: false },
        ],
      },
    };
    const res = requestAdminQuizQuestionCreate(session, quizId, body);
    expect(res).toStrictEqual({ error: 'INVALID_ANSWERS', message: expect.any(String) });
  });

  // 400 INVALID_ANSWERS (repeat answers)
  test('INVALID_ANSWERS: repeat answers', () => {
    const body: AdminQuizQuestionCreateBody = {
      questionBody: {
        ...baseBody().questionBody,
        answerOptions: [
          { answer: 'Sydney', correct: true },
          { answer: 'Sydney', correct: false },
        ],
      },
    };
    const res = requestAdminQuizQuestionCreate(session, quizId, body);
    expect(res).toStrictEqual({ error: 'INVALID_ANSWERS', message: expect.any(String) });
  });

  // 400 INVALID_ANSWERS (no correct answers)
  test('INVALID_ANSWERS: no correct answers', () => {
    const body: AdminQuizQuestionCreateBody = {
      questionBody: {
        ...baseBody().questionBody,
        answerOptions: [
          { answer: 'A', correct: false },
          { answer: 'B', correct: false },
        ],
      },
    };
    const res = requestAdminQuizQuestionCreate(session, quizId, body);
    expect(res).toStrictEqual({ error: 'INVALID_ANSWERS', message: expect.any(String) });
  });

  // 400 INVALID_TIMELIMIT (timeLimit <= 0)
  test('INVALID_TIMELIMIT: non-positive timeLimit', () => {
    const body: AdminQuizQuestionCreateBody = { questionBody: { ...baseBody().questionBody, timeLimit: MIN_QUESTION_TIME - 1 } };
    const res = requestAdminQuizQuestionCreate(session, quizId, body);
    expect(res).toStrictEqual({ error: 'INVALID_TIMELIMIT', message: expect.any(String) });
  });

  // 400 INVALID_TIMELIMIT (total time > 180)
  test('INVALID_TIMELIMIT: total quiz time exceeds 180 seconds', () => {
    // seed a 179s question via API (assume success)
    const first: AdminQuizQuestionCreateBody = { questionBody: { ...baseBody().questionBody, timeLimit: MAX_TOTAL_TIME - 1 } };
    const { questionId: seededId } = requestAdminQuizQuestionCreate(session, quizId, first) as { questionId: number };
    expect(typeof seededId).toBe('number');

    // attempt to add 2 seconds -> 181 total
    const second: AdminQuizQuestionCreateBody = { questionBody: { ...baseBody().questionBody, timeLimit: 2 } };
    const res = requestAdminQuizQuestionCreate(session, quizId, second);
    expect(res).toStrictEqual({ error: 'INVALID_TIMELIMIT', message: expect.any(String) });
  });

  // 400 INVALID_THUMBNAIL (empty string)
  test('INVALID_THUMBNAIL: empty string', () => {
    const body: AdminQuizQuestionCreateBody = { questionBody: { ...baseBody().questionBody, thumbnailUrl: '' } };
    const res = requestAdminQuizQuestionCreate(session, quizId, body);
    expect(res).toStrictEqual({ error: 'INVALID_THUMBNAIL', message: expect.any(String) });
  });

  // 400 INVALID_THUMBNAIL (not jpg/jpeg/png)
  test('INVALID_THUMBNAIL: invalid extension', () => {
    const body: AdminQuizQuestionCreateBody = {
      questionBody: { ...baseBody().questionBody, thumbnailUrl: 'https://x/a.gif' },
    };
    const res = requestAdminQuizQuestionCreate(session, quizId, body);
    expect(res).toStrictEqual({ error: 'INVALID_THUMBNAIL', message: expect.any(String) });
  });

  // 400 INVALID_THUMBNAIL (not http/https)
  test('INVALID_THUMBNAIL: invalid scheme', () => {
    const body: AdminQuizQuestionCreateBody = {
      questionBody: { ...baseBody().questionBody, thumbnailUrl: 'ftp://x/a.jpg' },
    };
    const res = requestAdminQuizQuestionCreate(session, quizId, body);
    expect(res).toStrictEqual({ error: 'INVALID_THUMBNAIL', message: expect.any(String) });
  });

  // 200 success
  test('creates a question and returns its questionId', () => {
    const { questionId } = requestAdminQuizQuestionCreate(session, quizId, baseBody()) as { questionId: number };
    expect(typeof questionId).toBe('number');
  });

  test('colours are correct', () => {
    requestAdminQuizQuestionCreate(session, quizId, baseBody()) as { questionId: number };

    const info = requestAdminQuizInfo(session, quizId) as AdminQuizInfoResponse;

    expect(info.questions[0].answerOptions[0].colour).toBe(ANSWER_COLOURS[0]);
    expect(info.questions[0].answerOptions[1].colour).toBe(ANSWER_COLOURS[1]);
  });

  test('side effect', () => {
    requestAdminQuizQuestionCreate(session, quizId, baseBody()) as { questionId: number };

    const info = requestAdminQuizInfo(session, quizId) as AdminQuizInfoResponse;

    expect(info.numQuestions).toBe(1);
    expect(info.timeLimit).toBe(baseBody().questionBody.timeLimit);
    expect(info.questions.length).toBe(1);

    requestAdminQuizQuestionCreate(session, quizId, baseBody()) as { questionId: number };

    const info2 = requestAdminQuizInfo(session, quizId) as AdminQuizInfoResponse;

    expect(info2.numQuestions).toBe(2);
    expect(info2.timeLimit).toBe(baseBody().questionBody.timeLimit * 2);
    expect(info2.questions.length).toBe(2);
  });
});
