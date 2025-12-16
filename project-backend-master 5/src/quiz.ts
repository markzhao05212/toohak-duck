import { getData } from './dataStore';
import { MIN_ANSWER_LENGTH, MAX_ANSWER_LENGTH, MAX_TOTAL_TIME, isValidLength, isValidPoints, isValidAnswersLength, findUserById, findQuizById, findQuestionIndexInQuiz, quizNameHasValidLength, quizNameHasValidCharacters, descriptionHasValidLength, getTimestamp, isValidThumbnailURL, ANSWER_COLOURS, doesQuizHaveActiveGames } from './quizHelper';
import { Quiz, EmptyObject, Question, AnswerOption } from './commonTypes';
import { AdminQuizInfoResponse, AdminQuizCreateResponse, AdminQuizListResponse, AdminQuizQuestionCreateBody, AdminQuizQuestionUpdateBody } from './quizTypes';

import { ToohakError } from './toohakError';

import { getUserFromSession } from './session';

/**
 * Retrieves information about a quiz for admin.
 *
 * @param {String} session - user session
 * @param {Number} quizId - The ID of the quiz.
 *
 * @returns {Number} quizId
 * @returns {String} name
 * @returns {Number} timeCreated
 * @returns {Number} timeLastEdited
 * @returns {AdminQuizInfoResponse} - successful or error messages.
 */
function adminQuizInfo(session: string, quizId: number): AdminQuizInfoResponse {
  const userId = getUserFromSession(session);

  findUserById(userId);
  // return error message if there is no such user

  const quiz = findQuizById(quizId);
  // return error message if there is no such quiz or this quiz does not belongs to this user
  if (quiz.userId !== userId) {
    throw new ToohakError('INVALID_QUIZ_ID', 'Quiz ID does not refer to a quiz that this user owns.');
  }

  let timeLimit = 0;
  for (const question of quiz.questions) {
    timeLimit += question.timeLimit;
  }

  // no error, return the info of the quiz
  return {
    quizId: quizId,
    name: quiz.name,
    timeCreated: quiz.timeCreated,
    timeLastEdited: quiz.timeLastEdited,
    description: quiz.description,
    numQuestions: quiz.questions.length,
    questions: quiz.questions,
    timeLimit: timeLimit,
    ...(quiz.thumbnailUrl !== undefined ? { thumbnailUrl: quiz.thumbnailUrl } : {})
  };
}

/**
 * Creates a new quiz for admin purposes
 *
 * @param {String} session
 * @param {String} name
 * @param {String} description
 *
 * @returns {AdminQuizCreateResponse|Error} quizId
 */
function adminQuizCreate(session: string, name: string, description: string): AdminQuizCreateResponse {
  const userId = getUserFromSession(session);
  // user must exist
  findUserById(userId);

  // quiz name must be 3 to 30 characters long inclusive
  if (!quizNameHasValidLength(name)) {
    throw new ToohakError('INVALID_QUIZ_NAME', 'quiz name must be between 3 to 30 characters inclusive');
  }

  // description must be less than or equal to 100 characters
  if (!descriptionHasValidLength(description)) {
    throw new ToohakError('INVALID_DESCRIPTION', 'description must be 100 characters or less');
  }

  // quiz name must only contain alphanumeric characters
  if (!quizNameHasValidCharacters(name)) {
    throw new ToohakError('INVALID_QUIZ_NAME', 'quiz name must only contain alphanumeric characters and spaces');
  }

  const data = getData();

  // quiz name must be unique for the given user
  for (const quiz of data.quizzes) {
    if (quiz.userId === userId && quiz.name === name) {
      throw new ToohakError('DUPLICATE_QUIZ_NAME', 'quiz with the same name already exists for the user');
    }
  }

  const newQuiz: Quiz = {
    quizId: data.nextQuizId++, // postfix increment is afterward
    userId: userId, // who owns this quiz?
    name: name,
    timeCreated: getTimestamp(),
    timeLastEdited: getTimestamp(),
    description: description,
    questions: [],
  };

  data.quizzes.push(newQuiz);

  return {
    quizId: newQuiz.quizId
  };
}

/**
 * Remove the quiz for admin purposes
 *
 * @param {String} session
 * @param {Number} quizId
 * @param {boolean} v2
 *
 * @returns {EmptyObject} - No return value or error object.
 */
function adminQuizRemove(session: string, quizId: number, v2: boolean = true): EmptyObject {
  const userId = getUserFromSession(session);

  const data = getData();
  findUserById(userId);
  const quizIndex = data.quizzes.findIndex(q => q.quizId === quizId);

  // Check if the quiz exists
  if (quizIndex === -1) {
    throw new ToohakError('INVALID_QUIZ_ID', 'Quiz ID does not refer to a valid quiz.');
  }

  // Only accessed if quiz exists
  const quiz = data.quizzes[quizIndex];

  // Check if the quiz belongs to the user
  if (quiz.userId !== userId) {
    throw new ToohakError('INVALID_QUIZ_ID', 'Quiz ID does not refer to a quiz that this user owns.');
  }

  if (v2 && doesQuizHaveActiveGames(quizId)) {
    throw new ToohakError('ACTIVE_GAME_EXISTS', 'Any game for this quiz is not in END state');
  }

  // Remove the quiz and re-removal will fail the next time
  data.quizzes.splice(quizIndex, 1);

  return {};
}

/**
 * Updates the name of quiz for admin purposes.
 *
 * @param {String} session - user session
 * @param {Number} quizId - The ID of the quiz.
 * @param {String} name - The name to assign to the quiz.
 *
 * @returns {EmptyObject} - No return value
 */
function adminQuizNameUpdate(session: string, quizId: number, name: string): EmptyObject {
  const userId = getUserFromSession(session);

  const data = getData();
  findUserById(userId);

  const quiz = findQuizById(quizId);
  // return error message if there is no such quiz or this quiz does not belongs to this user
  if (quiz.userId !== userId) {
    throw new ToohakError('INVALID_QUIZ_ID', 'Quiz ID does not refer to a quiz that this user owns.');
  }

  // return error message if name is too short to too long
  if (!quizNameHasValidLength(name)) {
    throw new ToohakError('INVALID_QUIZ_NAME', 'Name is either less than 3 characters long or more than 30 characters long.');
  }

  // return error message if invalid character detected
  if (!quizNameHasValidCharacters(name)) {
    throw new ToohakError('INVALID_QUIZ_NAME', 'Invalid character detected');
  }

  // return error message if name duplication is detected
  for (const q of data.quizzes) {
    if (q.userId === userId && q.name === name && q.quizId !== quizId) {
      throw new ToohakError('DUPLICATE_QUIZ_NAME', 'Name is already used by the current logged in user for another quiz.');
    }
  }

  quiz.name = name;
  quiz.timeLastEdited = getTimestamp();
  return {};
}

/**
 * Updates the description of quiz for admin purposes.
 *
 * @param {String} session
 * @param {Number} quizId
 * @param {String} description
 *
 * @returns {EmptyObject}  - No return value
 */
function adminQuizDescriptionUpdate(session: string, quizId: number, description: string): EmptyObject {
  const userId = getUserFromSession(session);

  findUserById(userId);
  // return error message if there is no such user

  const quiz = findQuizById(quizId);
  // return error message if there is no such quiz or this quiz does not belongs to this user
  if (quiz.userId !== userId) {
    throw new ToohakError('INVALID_QUIZ_ID', 'Quiz ID does not refer to a quiz that this user owns.');
  }

  // the length of the description must be less than 100
  if (!descriptionHasValidLength(description)) {
    throw new ToohakError('INVALID_DESCRIPTION', 'Invalid description length');
  }

  // setting the description and the timeLastEdited of the quiz
  quiz.description = description;
  quiz.timeLastEdited = getTimestamp();

  return {};
}

/**
 * List quizzes for a given user
 * @param {String} session
 *
 * @returns {AdminQuizListResponse}
 */
function adminQuizList(session: string): AdminQuizListResponse {
  const userId = getUserFromSession(session);
  findUserById(userId);

  // filter to only quiz owned by user
  const userQuizzes = getData().quizzes.filter(q => q.userId === userId);

  // then make into expected format
  const quizzes: AdminQuizListResponse['quizzes'] = userQuizzes.map(q => ({ quizId: q.quizId, name: q.name }));

  return { quizzes };
}

/**
 * update the thumbnail url of given quiz id
 * @param {String} session
 * @param {Number} quizId
 * @param {String} thumbnailURL
 * @returns { questionId: number }
 */
function adminQuizThumbnailUpdate(session: string, quizId: number, thumbnailURL: string): EmptyObject {
  const userId = getUserFromSession(session);

  const isValidUrl = isValidThumbnailURL(thumbnailURL);
  if (!isValidUrl) {
    throw new ToohakError('INVALID_THUMBNAIL', 'thumbnailUrl must start with http:// or https:// and end with .jpg, .jpeg or .png');
  }
  findUserById(userId);

  const quiz = findQuizById(quizId);
  if (quiz === undefined || quiz.userId !== userId) {
    throw new ToohakError('INVALID_QUIZ_ID', 'Quiz ID does not refer to a valid quiz or Quiz ID does not refer to a quiz that this user owns.');
  }
  quiz.thumbnailUrl = thumbnailURL;
  quiz.timeLastEdited = getTimestamp();
  return {};
}

/**
 * Create a new stub question for a particular quiz.
 * @param {String} session       The session of the user creating the question.
 * @param {Number} quizId        The ID of the quiz to add the question to.
 * @param {{
 *   questionBody: {
 *     question: String,
 *     timeLimit: Number,
 *     points: Number,
 *     answerOptions: { answer: string, correct: boolean }[],
 *     thumbnailUrl: string
 *   }
 * }} body
 *
 * @returns {{ questionId: number }}
 */
function adminQuizQuestionCreate(session: string, quizId: number, body: AdminQuizQuestionCreateBody): { questionId: number } {
  const userId = getUserFromSession(session);

  // user valid check
  findUserById(userId);

  const quiz = findQuizById(quizId);
  if (quiz.userId !== userId) {
    throw new ToohakError('INVALID_QUIZ_ID', 'Quiz ID does not refer to a quiz that this user owns.');
  }

  const { question, timeLimit, points, answerOptions, thumbnailUrl } = body.questionBody;

  // question char and point
  if (!isValidLength(question)) {
    throw new ToohakError('INVALID_QUESTION', 'Question must be between 5 and 50 characters.');
  }
  if (!isValidPoints(points)) {
    throw new ToohakError('INVALID_QUESTION', 'Points must be between 1 and 10 inclusive.');
  }

  // answer number and length
  if (!isValidAnswersLength(answerOptions)) {
    throw new ToohakError('INVALID_ANSWERS', 'There must be between 2 and 6 answer options.');
  }

  // answer length
  if (answerOptions.some(option => option.answer.trim().length < MIN_ANSWER_LENGTH || option.answer.trim().length > MAX_ANSWER_LENGTH)) {
    throw new ToohakError('INVALID_ANSWERS', 'Each answer must be 1 to 30 characters long.');
  }

  // at least one correct
  if (!answerOptions.some(option => option.correct)) {
    throw new ToohakError('INVALID_ANSWERS', 'At least one correct answer is required.');
  }

  // repeat answer
  const answers = answerOptions.map(option => option.answer.trim());
  const hasDuplicate = new Set(answers).size !== answers.length;
  if (hasDuplicate) {
    throw new ToohakError('INVALID_ANSWERS', 'Duplicate answers are not allowed.');
  }

  // timelimit <= 0
  if (!Number.isInteger(timeLimit) || timeLimit <= 0) {
    throw new ToohakError('INVALID_TIMELIMIT', 'timeLimit must be a positive integer.');
  }

  // thumbnail type wrong
  if (!isValidThumbnailURL(thumbnailUrl)) {
    throw new ToohakError('INVALID_THUMBNAIL', 'thumbnailUrl must start with http:// or https:// and end with .jpg, .jpeg or .png');
  }

  // total time <= 180
  let totalTime = 0;

  if (quiz.questions) {
    for (const question of quiz.questions) {
      totalTime += question.timeLimit;
    }
  }

  if (totalTime + timeLimit > MAX_TOTAL_TIME) {
    throw new ToohakError('INVALID_TIMELIMIT', 'Total quiz time must be at most 180 seconds.');
  }

  const data = getData();

  // success
  let colourIndex = 0;
  const colouredOptions = [];
  for (const opt of answerOptions) {
    colouredOptions.push({
      answerId: data.nextAnswerId++,
      answer: opt.answer,
      correct: opt.correct,
      colour: ANSWER_COLOURS[colourIndex++]
    });
  }

  const questionId = data.nextQuestionId;
  data.nextQuestionId = data.nextQuestionId + 1;

  const now = getTimestamp();

  const newQuestion = {
    questionId,
    question,
    timeLimit,
    points,
    answerOptions: colouredOptions,
    thumbnailUrl
  };

  quiz.questions.push(newQuestion);
  quiz.timeLastEdited = now;

  return { questionId };
}

/**
 * Delete a particular question from a quiz.
 *
 * @param {Number} quizId - The ID of the quiz.
 * @param {Number} questionId - The ID of the question to remove.
 * @param {String} session - The session of the user.
 * @param {boolean} v2 - does it throw excpetions
 *
 * @returns {EmptyObject} - No return value or error object.
 */
function adminQuizQuestionRemove(quizId: number, questionId: number, session: string, v2: boolean = true): EmptyObject {
  const userId = getUserFromSession(session);
  // Check if user exists
  findUserById(userId);

  // Check if quiz exists
  const quiz = findQuizById(quizId);
  if (quiz.userId !== userId) {
    throw new ToohakError('INVALID_QUIZ_ID', 'The quiz is not owned by the user');
  }

  // check if quiz is active
  if (v2 && doesQuizHaveActiveGames(quizId)) {
    throw new ToohakError('ACTIVE_GAME_EXISTS', 'Any game for this quiz is not in END state');
  }

  // Find the question index in the quiz
  const questionIndex = findQuestionIndexInQuiz(quiz, questionId);
  if (questionIndex === -1) {
    throw new ToohakError('INVALID_QUESTION_ID', 'Question Id does not refer to a valid question within this quiz');
  }

  // Remove the question from the quiz
  quiz.questions.splice(questionIndex, 1);

  // Update the timeLastEdited
  quiz.timeLastEdited = getTimestamp();

  return {};
}

/**
 * Update a particular question within a quiz.
 *
 * @param {String} session
 * @param {Number} quizId
 * @param {Number} questionId
 * @param {AdminQuizQuestionUpdateBody} body
 * @returns {EmptyObject}
 */
function adminQuizQuestionUpdate(session: string, quizId: number, questionId: number, body: AdminQuizQuestionUpdateBody): EmptyObject {
  const userId = getUserFromSession(session);

  // Check user exists
  findUserById(userId);

  // Check quiz exists
  const quiz = findQuizById(quizId);
  if (quiz.userId !== userId) {
    throw new ToohakError('INVALID_QUIZ_ID', 'Quiz ID does not refer to a valid quiz or it is not owned by the user.');
  }

  // Check question exists
  const quizIndex = quiz.questions.findIndex(q => q.questionId === questionId);
  if (quizIndex === -1) {
    throw new ToohakError('INVALID_QUESTION_ID', 'Question Id does not refer to a valid question within this quiz.');
  }

  // Check questionBody exists
  const questionBody = body.questionBody;
  const { question, timeLimit, points, answerOptions, thumbnailUrl } = questionBody;

  // Check question validity (length & points)
  if (typeof question !== 'string' || !isValidLength(question)) {
    throw new ToohakError('INVALID_QUESTION', 'Question string is less than 5 characters in length or greater than 50 characters in length.');
  }

  if (!Number.isInteger(points) || !isValidPoints(points)) {
    throw new ToohakError('INVALID_QUESTION', 'The points awarded for the question are less than 1 or greater than 10.');
  }

  // Check answer count and length
  if (!Array.isArray(answerOptions) || !isValidAnswersLength(answerOptions)) {
    throw new ToohakError('INVALID_ANSWERS', 'The question has more than 6 answers or less than 2 answers.');
  }

  // Check answer length
  if (answerOptions.some(option => option.answer.trim().length < MIN_ANSWER_LENGTH || option.answer.trim().length > MAX_ANSWER_LENGTH)) {
    throw new ToohakError('INVALID_ANSWERS', 'The length of any answer is shorter than 1 character long, or longer than 30 characters long.');
  }

  // Check for duplicate answers
  const normalized = answerOptions.map(opt => opt.answer.trim().toLowerCase());
  if (new Set(normalized).size !== normalized.length) {
    throw new ToohakError('INVALID_ANSWERS', 'Any answer strings are duplicates of one another (within the same question).');
  }

  // Check for at least one correct answer
  if (!answerOptions.some(opt => opt.correct)) {
    throw new ToohakError('INVALID_ANSWERS', 'There are no correct answers.');
  }

  // Check timeLimit validity
  if (!Number.isInteger(timeLimit) || timeLimit <= 0) {
    throw new ToohakError('INVALID_TIMELIMIT', 'The question timeLimit is less than or equal to 0.');
  }

  // Check total quiz time (<= 180 seconds)
  const oldTime = quiz.questions[quizIndex].timeLimit;
  let total = 0;
  for (const question of quiz.questions) {
    total += question.timeLimit;
  }
  const newTotal = total - oldTime + timeLimit;

  if (newTotal > MAX_TOTAL_TIME) {
    throw new ToohakError('INVALID_TIMELIMIT', 'If this question were to be updated, the sum of the question timeLimits in the quiz exceeds 3 minutes.');
  }

  // Check thumbnail URL validity
  if (thumbnailUrl !== undefined && !isValidThumbnailURL(thumbnailUrl)) {
    throw new ToohakError('INVALID_THUMBNAIL', 'thumbnailUrl must start with http:// or https:// and end with .jpg, .jpeg or .png');
  }

  const data = getData();

  // Success: generate coloured answer options
  let colourIndex = 0;
  const colouredOptions: AnswerOption[] = answerOptions.map((option: { answer: string; correct: boolean }) => ({
    answerId: data.nextAnswerId++,
    answer: option.answer.trim(),
    correct: !!option.correct,
    colour: ANSWER_COLOURS[colourIndex++]
  }));

  // Write updated question and refresh timestamps
  const nextThumbnail = thumbnailUrl ?? quiz.questions[quizIndex].thumbnailUrl;

  const updatedQuestion: Question = {
    questionId,
    question,
    timeLimit,
    points,
    answerOptions: colouredOptions,
    thumbnailUrl: nextThumbnail
  };

  // Replace the old question
  quiz.questions[quizIndex] = updatedQuestion;

  quiz.timeLastEdited = getTimestamp();

  return {};
}

export { adminQuizInfo, adminQuizCreate, adminQuizRemove, adminQuizNameUpdate, adminQuizDescriptionUpdate, adminQuizList, adminQuizThumbnailUpdate, adminQuizQuestionCreate, adminQuizQuestionRemove, adminQuizQuestionUpdate };
