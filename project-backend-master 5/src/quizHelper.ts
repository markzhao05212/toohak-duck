import { getData } from './dataStore';
import { User, Quiz, GameState } from './commonTypes';
import { ToohakError } from './toohakError';

const MIN_QUIZ_NAME_LENGTH = 3;
const MAX_QUIZ_NAME_LENGTH = 30;

const MAX_DESCRIPTION_LENGTH = 100;

const MIN_QUESTION_NAME_LENGTH = 5;
const MAX_QUESTION_NAME_LENGTH = 50;

const MIN_POINTS = 1;
const MAX_POINTS = 10;

const MIN_ANSWERS = 2;
const MAX_ANSWERS = 6;

const MIN_ANSWER_LENGTH = 1;
const MAX_ANSWER_LENGTH = 30;

const MIN_QUESTION_TIME = 1;

const MAX_TOTAL_TIME = 180;

const ANSWER_COLOURS = ['red', 'blue', 'green', 'yellow', 'purple', 'pink', 'orange'];

/** Check if the first character of a string is an uppercase letter
 *
 * @param {String} char
 * @returns {Boolean}
 */
function isUppercase(char: string): boolean {
  const charCode = char.charCodeAt(0);
  return (charCode >= 'A'.charCodeAt(0) && charCode <= 'Z'.charCodeAt(0));
};

/** Check if the first character of a string is a lowercase letter
 *
 * @param {String} char
 * @returns {Boolean}
 */
function isLowercase(char: string): boolean {
  const charCode = char.charCodeAt(0);
  return (charCode >= 'a'.charCodeAt(0) && charCode <= 'z'.charCodeAt(0));
};

/** Check if the first character of a string is an uppercase or lowercase letter
 *
 * @param {String} char
 * @returns {Boolean}
 */
function isLetter(char: string): boolean {
  return isLowercase(char) || isUppercase(char);
}

/** Check if the first character of a string is a number
 *
 * @param {String} char
 * @returns {Boolean}
 */
function isNumber(char: string): boolean {
  const charCode = char.charCodeAt(0);
  return (charCode >= '0'.charCodeAt(0) && charCode <= '9'.charCodeAt(0));
};

/** Find a user by ID. Returns undefined if not found
 *
 * @param {Number} userId
 * @returns {User}
 */
function findUserById(userId: number): User {
  const user = getData().users.find(u => u.userId === userId)!; // user will always be defined because sessions are always valid
  // if (!user) {
  //   throw new ToohakError('UNAUTHORISED', 'user with userId does not exist');
  // }
  return user;
}

/** Find a quiz by ID. Returns undefined if not found
 *
 * @param {Number} quizId
 * @returns {Quiz}
 */

function findQuizById(quizId: number): Quiz {
  const quiz = getData().quizzes.find(q => q.quizId === quizId);
  if (!quiz) {
    throw new ToohakError('INVALID_QUIZ_ID', 'quiz with quizId does not exist');
  }
  return quiz;
}

/** Find the index of a question within a quiz. Returns -1 if not found
 *
 * @param {Quiz} quiz - The quiz to search in
 * @param {Number} questionId - The ID of the question to find
 * @returns {Number} - The index of the question, or -1 if not found
 */
function findQuestionIndexInQuiz(quiz: Quiz, questionId: number): number {
  const foundQuestion = quiz.questions.find(q => q.questionId === questionId);

  if (!foundQuestion) {
    return -1;
  }

  return quiz.questions.indexOf(foundQuestion);
}

/** Check if a quiz name has a valid length
 *
 * @param {String} name
 * @returns {Boolean}
 */
function quizNameHasValidLength(name: string): boolean {
  return name.length >= MIN_QUIZ_NAME_LENGTH && name.length <= MAX_QUIZ_NAME_LENGTH;
}

/** Check if a quiz description has a valid length
 *
 * @param {String} description
 * @returns {Boolean}
 */
function descriptionHasValidLength(description: string): boolean {
  return description.length <= MAX_DESCRIPTION_LENGTH;
}

/** Check if a quiz name consists only of valid characters (spaces, alphanumeric)
 *
 * @param {String} name
 * @returns {Boolean}
 */
function quizNameHasValidCharacters(name: string): boolean {
  const isAllowedInQuizName = (char: string): boolean => {
    return char === ' ' || isNumber(char) || isLetter(char);
  };

  return Array.from(name).every(isAllowedInQuizName);
}

/** Get the current unix timestamp rounded up
 *
 * @returns {Number}
 */
function getTimestamp(): number {
  return Math.floor(Date.now() / 1000);
}

/** Check if the thumbnail URL is valid or not
 *
 * @param {String} url
 * @returns {Boolean}
 */

function isValidThumbnailURL(url: string): boolean {
  const lower = url.toLowerCase();
  const hasHeader = lower.startsWith('http://') || lower.startsWith('https://');
  const hasEnd = lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.png');
  return hasHeader && hasEnd;
}

/** Check if the question string has a valid length.
 *
 * @param {String} question
 * @returns {Boolean}
 */
function isValidLength(question: string): boolean {
  return question.length >= MIN_QUESTION_NAME_LENGTH && question.length <= MAX_QUESTION_NAME_LENGTH;
}

/** Check if the given points value is within the valid range.
 *
 * @param {Number} points
 * @returns {Boolean}
 */
function isValidPoints(points: number): boolean {
  return points >= MIN_POINTS && points <= MAX_POINTS;
}

/** Check if the number of answer options is within the valid range.
 *
 * @param {{ answer: String; correct: Boolean }[]} option
 * @returns {Boolean}
 */
function isValidAnswersLength(option: { answer: string; correct: boolean }[]): boolean {
  return option.length >= MIN_ANSWERS && option.length <= MAX_ANSWERS;
}

/** Check if any active game with the quiz exists
 * @param {number} quizId
 * @returns {boolean}
 */
function doesQuizHaveActiveGames(quizId: number) {
  return getData().games.find((game) => {
    return game.quiz.quizId === quizId && game.state !== GameState.END;
  });
}

export { MIN_QUIZ_NAME_LENGTH, MAX_QUIZ_NAME_LENGTH, MAX_DESCRIPTION_LENGTH, MIN_ANSWER_LENGTH, MAX_ANSWER_LENGTH, MAX_TOTAL_TIME, MIN_QUESTION_NAME_LENGTH, MAX_QUESTION_NAME_LENGTH, MIN_POINTS, MAX_POINTS, MIN_QUESTION_TIME, ANSWER_COLOURS, isValidLength, isValidPoints, isValidAnswersLength, findUserById, findQuizById, findQuestionIndexInQuiz, quizNameHasValidCharacters, quizNameHasValidLength, descriptionHasValidLength, getTimestamp, isValidThumbnailURL, doesQuizHaveActiveGames };
