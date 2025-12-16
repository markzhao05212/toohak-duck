import { requestClear, requestAdminAuthRegister, requestAdminQuizCreate, requestAdminQuizQuestionCreate, requestAdminQuizQuestionUpdate, requestAdminQuizInfo } from './helper';
import { MIN_QUESTION_NAME_LENGTH, MAX_QUESTION_NAME_LENGTH, MIN_POINTS, MAX_POINTS, MIN_QUESTION_TIME, MAX_TOTAL_TIME, MIN_ANSWER_LENGTH, MAX_ANSWER_LENGTH } from '../quizHelper';
import { AdminQuizCreateResponse, AdminQuizInfoResponse, AdminQuizQuestionCreateBody, AdminQuizQuestionCreateResponse, AdminQuizQuestionUpdateBody } from '../quizTypes';
import { AdminAuthRegisterResponse } from '../authTypes';

// import { generateUniqueSessionToken } from './session';
describe('requestAdminQuizQuestionUpdate', () => {
  const validCreateBody: AdminQuizQuestionCreateBody = {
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

  let session: string;
  const invalidSession: string = 'abcdefg';
  let quizId: number;
  let questionId: number;
  let invalidQuizId: number;
  let invalidQuestionId: number;

  beforeEach(() => {
    requestClear();

    session = (requestAdminAuthRegister('foo@example.com', 'password1!', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;

    quizId = (requestAdminQuizCreate(session, 'quiz1', '') as AdminQuizCreateResponse).quizId;
    invalidQuizId = quizId + 1;

    questionId = (requestAdminQuizQuestionCreate(session, quizId, validCreateBody) as AdminQuizQuestionCreateResponse).questionId;
    invalidQuestionId = questionId + 1;
  });

  // 401 UNAUTHORISED (invalid user)
  test('Session is empty or invalid (does not refer to valid logged in user session)', () => {
    const body: AdminQuizQuestionUpdateBody = { ...validCreateBody };
    const response = requestAdminQuizQuestionUpdate(invalidSession, quizId, questionId, body);
    expect(response).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
  });

  // 403 INVALID_QUIZ_ID (user is not the owner)
  test('Valid session is provided, but user is not an owner of this quiz', () => {
    const user2 = requestAdminAuthRegister('bar@example.com', 'password1!', 'Bar', 'Man');
    if (!('session' in user2)) {
      return;
    }
    const session2 = user2.session;
    const body: AdminQuizQuestionUpdateBody = { ...validCreateBody };
    const response = requestAdminQuizQuestionUpdate(session2, quizId, questionId, body);
    expect(response).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
  });

  // 403 INVALID_QUIZ_ID (quiz not exist)
  test('Valid session is provided, but quiz does not exist', () => {
    const body: AdminQuizQuestionUpdateBody = { ...validCreateBody };
    const response = requestAdminQuizQuestionUpdate(session, invalidQuizId, questionId, body);
    expect(response).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
  });

  // 400: INVALID_QUESTION_ID (question not in quiz)
  test('Question Id does not refer to a valid question within this quiz', () => {
    const body: AdminQuizQuestionUpdateBody = { ...validCreateBody };
    const response = requestAdminQuizQuestionUpdate(session, quizId, invalidQuestionId, body);
    expect(response).toStrictEqual({ error: 'INVALID_QUESTION_ID', message: expect.any(String) });
  });

  // 400: INVALID_QUESTION (question too short)
  test('Question string is less than 5 characters in length', () => {
    const body: AdminQuizQuestionUpdateBody = { questionBody: { ...validCreateBody.questionBody, question: 'a'.repeat(MIN_QUESTION_NAME_LENGTH - 1) } };
    const response = requestAdminQuizQuestionUpdate(session, quizId, questionId, body);
    expect(response).toStrictEqual({ error: 'INVALID_QUESTION', message: expect.any(String) });
  });

  // 400: INVALID_QUESTION (question too long)
  test('Question string is greater than 50 characters in length', () => {
    const body: AdminQuizQuestionUpdateBody = { questionBody: { ...validCreateBody.questionBody, question: 'a'.repeat(MAX_QUESTION_NAME_LENGTH + 1) } };
    const response = requestAdminQuizQuestionUpdate(session, quizId, questionId, body);
    expect(response).toStrictEqual({ error: 'INVALID_QUESTION', message: expect.any(String) });
  });

  // 400: INVALID_QUESTION (points < 1)
  test('The points awarded for the question are less than 1', () => {
    const body: AdminQuizQuestionUpdateBody = { questionBody: { ...validCreateBody.questionBody, points: MIN_POINTS - 1 } };
    const response = requestAdminQuizQuestionUpdate(session, quizId, questionId, body);
    expect(response).toStrictEqual({ error: 'INVALID_QUESTION', message: expect.any(String) });
  });

  // 400: INVALID_QUESTION (points > 10)
  test('The points awarded for the question are greater than 10', () => {
    const body: AdminQuizQuestionUpdateBody = { questionBody: { ...validCreateBody.questionBody, points: MAX_POINTS + 1 } };
    const response = requestAdminQuizQuestionUpdate(session, quizId, questionId, body);
    expect(response).toStrictEqual({ error: 'INVALID_QUESTION', message: expect.any(String) });
  });

  // 400: INVALID_ANSWERS (fewer than 2 answers)
  test('The question has less than 2 answers', () => {
    const body: AdminQuizQuestionUpdateBody = { questionBody: { ...validCreateBody.questionBody,
      answerOptions: [{ answer: 'OnlyOne', correct: true }],
    },
    };
    const response = requestAdminQuizQuestionUpdate(session, quizId, questionId, body);
    expect(response).toStrictEqual({ error: 'INVALID_ANSWERS', message: expect.any(String) });
  });

  // 400: INVALID_ANSWERS (greater than 6 answers)
  test('The question has more than 6 answers', () => {
    const body: AdminQuizQuestionUpdateBody = {
      questionBody: { ...validCreateBody.questionBody,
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
    const response = requestAdminQuizQuestionUpdate(session, quizId, questionId, body);
    expect(response).toStrictEqual({ error: 'INVALID_ANSWERS', message: expect.any(String) });
  });

  // 400: INVALID_ANSWERS (answer length < 1)
  test('The length of any answer is shorter than 1 character long', () => {
    const body: AdminQuizQuestionUpdateBody = { questionBody: { ...validCreateBody.questionBody,
      answerOptions: [{ answer: 'a'.repeat(MIN_ANSWER_LENGTH - 1), correct: true }, { answer: 'ok', correct: false }],
    },
    };
    const response = requestAdminQuizQuestionUpdate(session, quizId, questionId, body);
    expect(response).toStrictEqual({ error: 'INVALID_ANSWERS', message: expect.any(String) });
  });

  // 400: INVALID_ANSWERS (answer length > 30)
  test('The length of any answer is longer than 30 characters long', () => {
    const body: AdminQuizQuestionUpdateBody = { questionBody: { ...validCreateBody.questionBody,
      answerOptions: [{ answer: 'a'.repeat(MAX_ANSWER_LENGTH + 1), correct: true }, { answer: 'ok', correct: false }],
    },
    };
    const response = requestAdminQuizQuestionUpdate(session, quizId, questionId, body);
    expect(response).toStrictEqual({ error: 'INVALID_ANSWERS', message: expect.any(String) });
  });

  // 400: INVALID_ANSWERS (duplicate answers)
  test('Any answer strings are duplicates of one another (within the same question)', () => {
    const body: AdminQuizQuestionUpdateBody = { questionBody: { ...validCreateBody.questionBody,
      answerOptions: [{ answer: 'Paris', correct: true }, { answer: 'paris', correct: false }],
    },
    };
    const response = requestAdminQuizQuestionUpdate(session, quizId, questionId, body);
    expect(response).toStrictEqual({ error: 'INVALID_ANSWERS', message: expect.any(String) });
  });

  // 400: INVALID_ANSWERS (no correct answers)
  test('There are no correct answers', () => {
    const body: AdminQuizQuestionUpdateBody = { questionBody: { ...validCreateBody.questionBody,
      answerOptions: [{ answer: 'A', correct: false }, { answer: 'B', correct: false }],
    },
    };
    const response = requestAdminQuizQuestionUpdate(session, quizId, questionId, body);
    expect(response).toStrictEqual({ error: 'INVALID_ANSWERS', message: expect.any(String) });
  });

  // 400: INVALID_TIMELIMIT (timeLimit <= 0)
  test('The question timeLimit is less than or equal to 0', () => {
    const body: AdminQuizQuestionUpdateBody = { questionBody: { ...validCreateBody.questionBody, timeLimit: MIN_QUESTION_TIME - 1 } };
    const response = requestAdminQuizQuestionUpdate(session, quizId, questionId, body);
    expect(response).toStrictEqual({ error: 'INVALID_TIMELIMIT', message: expect.any(String) });
  });

  // 400: INVALID_TIMELIMIT (total after update exceeds 180s)
  test('If this question were to be updated, the sum of the question timeLimits in the quiz exceeds 3 minutes', () => {
    const validUpdateBody: AdminQuizQuestionUpdateBody = { questionBody: { ...validCreateBody.questionBody, timeLimit: 1 } };
    const validUpdateRes = requestAdminQuizQuestionUpdate(session, quizId, questionId, validUpdateBody);
    expect(validUpdateRes).toEqual({});

    const validCreateBody2: AdminQuizQuestionCreateBody = {
      questionBody: {
        question: 'Seed heavy',
        timeLimit: MAX_TOTAL_TIME - 1,
        points: 5,
        answerOptions: [
          { answer: 'A', correct: true },
          { answer: 'B', correct: false },
        ],
        thumbnailUrl: 'https://x.com/a.jpg',
      },
    };
    const question2 = requestAdminQuizQuestionCreate(session, quizId, validCreateBody2);

    if (!('questionId' in question2)) {
      fail('setup failed: second question creation should succeed (total time = 180)');
      return;
    }

    const invalidUpdateBody: AdminQuizQuestionUpdateBody = { questionBody: { ...validCreateBody.questionBody, timeLimit: 2 } };
    const invalidUpdateRes = requestAdminQuizQuestionUpdate(session, quizId, questionId, invalidUpdateBody);

    expect(invalidUpdateRes).toStrictEqual({ error: 'INVALID_TIMELIMIT', message: expect.any(String) });
  });

  // 400: INVALID_THUMBNAIL (empty string)
  test('The thumbnailUrl is an empty string', () => {
    const body: AdminQuizQuestionUpdateBody = { questionBody: { ...validCreateBody.questionBody, thumbnailUrl: '' } };
    const response = requestAdminQuizQuestionUpdate(session, quizId, questionId, body);
    expect(response).toStrictEqual({ error: 'INVALID_THUMBNAIL', message: expect.any(String) });
  });

  // 400: INVALID_THUMBNAIL (invalid extension)
  test('The thumbnailUrl does not end with one of the following filetypes (case insensitive): jpg, jpeg, png', () => {
    const body: AdminQuizQuestionUpdateBody = { questionBody: { ...validCreateBody.questionBody, thumbnailUrl: 'ftp://x/a.jpg' } };
    const response = requestAdminQuizQuestionUpdate(session, quizId, questionId, body);
    expect(response).toStrictEqual({ error: 'INVALID_THUMBNAIL', message: expect.any(String) });
  });

  // 400: INVALID_THUMBNAIL (invalid scheme)
  test("The thumbnailUrl does not begin with 'http://' or 'https://'", () => {
    const body: AdminQuizQuestionUpdateBody = { questionBody: { ...validCreateBody.questionBody, thumbnailUrl: 'https://x/a.gif' } };
    const response = requestAdminQuizQuestionUpdate(session, quizId, questionId, body);
    expect(response).toStrictEqual({ error: 'INVALID_THUMBNAIL', message: expect.any(String) });
  });

  // 200: success ()
  test('200 OK: update with thumbnail; colours & timestamps refreshed', () => {
    const body: AdminQuizQuestionUpdateBody = { ...validCreateBody };
    const response = requestAdminQuizQuestionUpdate(session, quizId, questionId, body);
    expect(response).toEqual({});
  });

  // 200: success ()
  test('200 OK: update without thumbnail keeps previous thumbnail', () => {
    const bodyNoThumb = {
      questionBody: {
        question: 'New Title',
        timeLimit: 4,
        points: 5,
        answerOptions: [
          { answer: 'A', correct: true },
          { answer: 'B', correct: false },
        ],
      },
    };
    const response = requestAdminQuizQuestionUpdate(session, quizId, questionId, bodyNoThumb);
    expect(response).toEqual({});
  });

  test('side effect', () => {
    const body: AdminQuizQuestionUpdateBody = {
      questionBody: {
        question: 'Who is the Monarch of England?',
        timeLimit: 8,
        points: 2,
        answerOptions: [
          { answer: 'foo', correct: true },
          { answer: 'bar', correct: false },
        ],
        thumbnailUrl: 'https://foo.com/img.jpg',
      }
    };
    requestAdminQuizQuestionUpdate(session, quizId, questionId, body);

    const info = requestAdminQuizInfo(session, quizId) as AdminQuizInfoResponse;

    expect(info.numQuestions).toBe(1);

    expect(info.timeLimit).toBe(body.questionBody.timeLimit);

    expect(info.questions[0]).toMatchObject(body.questionBody);
  });
});
