import process from 'process';
import config from '../config.json';
import request from 'sync-request-curl';
import { AdminAuthRegisterResponse, AdminUserDetailsResponse } from '../authTypes';
import { AdminQuizCreateResponse, AdminQuizInfoResponse, AdminQuizListResponse, AdminQuizQuestionCreateBody, AdminQuizQuestionUpdateBody, AdminQuizQuestionCreateResponse } from '../quizTypes';
import { Error, EmptyObject } from '../commonTypes';

import { AdminQuizGameListResponse, AdminQuizGameStatusResponse, PlayerInfoResponse, PlayerQuestionResultsResponse, GameResultsResponse } from '../gameTypes';

const PORT: number = parseInt(process.env.PORT || config.port);
const HOST: string = process.env.IP || '127.0.0.1';

const TIMEOUT_MS = 10000;

const SERVER_URL = `http://${HOST}:${PORT}`;

// const ADMIN_AUTH_REGISTER_SUCCESS = { userId: expect.any(Number), session: expect.any(String) };
// const INVALID_EMAIL = { error: 'INVALID_EMAIL', message: expect.any(String) };
// const INVALID_FIRST_NAME = { error: 'INVALID_FIRST_NAME', message: expect.any(String) };
// const INVALID_LAST_NAME = { error: 'INVALID_LAST_NAME', message: expect.any(String) };
// const INVALID_PASSWORD = { error: 'INVALID_PASSWORD', message: expect.any(String) };

const ERROR_STATUS_CODE_MAP = new Map([
  ['INVALID_PASSWORD', 400],
  ['INVALID_EMAIL', 400],
  ['INVALID_FIRST_NAME', 400],
  ['INVALID_LAST_NAME', 400],
  ['INVALID_QUIZ_NAME', 400],
  ['DUPLICATE_QUIZ_NAME', 400],
  ['INVALID_DESCRIPTION', 400],
  ['INVALID_OLD_PASSWORD', 400],
  ['INVALID_NEW_PASSWORD', 400],
  ['INVALID_QUESTION', 400],
  ['INVALID_ANSWERS', 400],
  ['INVALID_TIMELIMIT', 400],
  ['INVALID_THUMBNAIL', 400],
  ['INVALID_QUESTION_ID', 400],
  ['INVALID_CREDENTIALS', 400],
  ['UNAUTHORISED', 401],
  ['INVALID_QUIZ_ID', 403],
  ['INVALID_PLAYER_ID', 400],
  ['INVALID_POSITION', 400],
  ['INCOMPATIBLE_GAME_STATE', 400],
  ['INVALID_ANSWER_IDS', 400],
  ['INVALID_GAME_ID', 400],
  ['INVALID_GAME', 400],
  ['INVALID_QUIZ', 400],
  ['MAX_ACTIVATE_GAMES', 400],
  ['QUIZ_IS_EMPTY', 400],
  ['INVALID_PLAYER_NAME', 400],
  ['INVALID_GAME_ID', 400],
  ['INVALID_ACTION', 400],
  ['ACTIVE_GAME_EXISTS', 400]
]);

/**
 * checks that the status code is correct for the reponse
 * @param {object} responseBody the parsed json of the response
 * @param {number} statusCode the status code from the response
 */
function expectResponseErrorStatusCode(responseBody: object | Error, statusCode: number) {
  if ('error' in responseBody) {
    const expectedStatusCode = ERROR_STATUS_CODE_MAP.get(responseBody.error as string);
    expect(statusCode).toStrictEqual(expectedStatusCode);
  } else {
    expect(statusCode).toStrictEqual(200);
  }
}

/**
 * clears the datastore (helper)
 */
function requestClear() {
  const res = request('DELETE', SERVER_URL + '/v1/clear', { timeout: TIMEOUT_MS });

  const responseBody = JSON.parse(res.body.toString());

  expectResponseErrorStatusCode(responseBody, res.statusCode);
}

/**
 * helper function for adminAuthRegister
 * @param {String} email
 * @param {String} password
 * @param {String} nameFirst
 * @param {string} nameLast
 *
 * @returns {AdminAuthRegisterResponse} - session if successful
 * @returns {Error} - if failed
 */
function requestAdminAuthRegister(email: string, password: string, nameFirst: string, nameLast: string): AdminAuthRegisterResponse | Error {
  const options = {
    json: {
      email: email,
      password: password,
      nameFirst: nameFirst,
      nameLast: nameLast
    },
    timeout: TIMEOUT_MS
  };

  const res = request('POST', SERVER_URL + '/v1/admin/auth/register', options);

  const responseBody = JSON.parse(res.body.toString());

  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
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
function requestAdminQuizCreate(session: string, name: string, description: string): AdminQuizCreateResponse | Error {
  const options = {
    json: {
      name: name,
      description: description
    },
    headers: {
      session: session
    },
    timeout: TIMEOUT_MS
  };

  const res = request('POST', SERVER_URL + '/v1/admin/quiz', options);

  const responseBody = JSON.parse(res.body.toString());

  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * logs a user out (helper)
 * @param {string} session
 * @returns {EmptyObject} on success
 * @returns {Error} when session is invalid
 */
function requestAdminAuthLogout(session: string): EmptyObject | Error {
  const options = {
    headers: {
      session: session
    },
    timeout: TIMEOUT_MS
  };

  const res = request('POST', SERVER_URL + '/v1/admin/auth/logout', options);

  const responseBody = JSON.parse(res.body.toString());

  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * Retrieves information about a quiz for admin (helper)
 *
 * @param {String} session - user session
 * @param {Number} quizId - The ID of the quiz.
 *
 * @returns {Number} quizId
 * @returns {String} name
 * @returns {Number} timeCreated
 * @returns {Number} timeLastEdited
 * @returns {AdminQuizInfoResponse | Error} - successful or error messages.
 */
function requestAdminQuizInfo(session: string, quizId: number): AdminQuizInfoResponse | Error {
  const options = {
    headers: {
      session: session
    },
    timeout: TIMEOUT_MS
  };

  const res = request('GET', SERVER_URL + `/v1/admin/quiz/${quizId}`, options);

  const responseBody = JSON.parse(res.body.toString());

  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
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
function requestAdminQuizNameUpdate(session: string, quizId: number, name: string): EmptyObject | Error {
  const options = {
    json: {
      name: name
    },
    headers: {
      'Content-Type': 'application/json',
      session,
    },
    timeout: TIMEOUT_MS,
  };

  const res = request('PUT', SERVER_URL + `/v1/admin/quiz/${quizId}/name`, options);

  const responseBody = JSON.parse(res.body.toString());

  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * update the thumbnail url of given quiz id
 * @param {String} session
 * @param {Number} quizId
 * @param {String} thumbnailURL
 * @returns { questionId: number }
 */
function requestAdminQuizThumbnailUpdate(session: string, quizId: number, thumbnailUrl: string): EmptyObject | Error {
  const options = {
    json: {
      thumbnailUrl: thumbnailUrl
    },
    headers: {
      session
    },
    timeout: TIMEOUT_MS,
  };

  const res = request('PUT', SERVER_URL + `/v1/admin/quiz/${quizId}/thumbnail`, options);

  const responseBody = JSON.parse(res.body.toString());

  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * Updates the description of quiz for admin purposes (helper)
 *
 * @param {String} session
 * @param {Number} quizId
 * @param {String} description
 *
 * @returns {EmptyObject}  - No return value
 */
function requestAdminQuizDescriptionUpdate(session: string, quizId: number, description: string): EmptyObject | Error {
  const options = {
    json: {
      description: description
    },
    headers: {
      'Content-Type': 'application/json',
      session,
    },
    timeout: TIMEOUT_MS,
  };
  const res = request('PUT', SERVER_URL + `/v1/admin/quiz/${quizId}/description`, options);

  const responseBody = JSON.parse(res.body.toString());

  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * List quizzes for a given user (helper)
 * @param {String} session
 *
 * @returns {AdminQuizListResponse}
 */
function requestAdminQuizList(session: string): AdminQuizListResponse | Error {
  const options = {
    headers: {
      session: session
    },
    timeout: TIMEOUT_MS
  };

  const res = request('GET', SERVER_URL + '/v1/admin/quiz/list', options);

  const responseBody = JSON.parse(res.body.toString());

  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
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
function requestAdminQuizRemove(session: string, quizId: number, v2: boolean = true): EmptyObject | Error {
  const options = {
    headers: {
      session: session
    },
    timeout: TIMEOUT_MS
  };

  const version = v2 ? 'v2' : 'v1';
  const res = request('DELETE', SERVER_URL + `/${version}/admin/quiz/${quizId}`, options);

  const responseBody = JSON.parse(res.body.toString());

  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * Create a new stub question for a particular quiz (helper)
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
function requestAdminQuizQuestionCreate(session: string, quizId: number, body: AdminQuizQuestionCreateBody): AdminQuizQuestionCreateResponse | Error {
  const options = {
    headers: {
      session,
    },
    json: body,
    timeout: TIMEOUT_MS,
  };

  const res = request('POST', SERVER_URL + `/v1/admin/quiz/${quizId}/question`, options);

  const responseBody = JSON.parse(res.body.toString());

  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody as AdminQuizQuestionCreateResponse | Error;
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
function requestAdminQuizQuestionUpdate(session: string, quizId: number, questionId: number, body: AdminQuizQuestionUpdateBody): EmptyObject | Error {
  const options = {
    headers: {
      session,
    },
    json: body,
    timeout: TIMEOUT_MS,
  };

  const res = request('PUT', SERVER_URL + `/v1/admin/quiz/${quizId}/question/${questionId}`, options);

  const responseBody = JSON.parse(res.body.toString());

  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * Logout a user and remove their session
 * @param {string} session
 * @param {boolean} v2
 * @returns {Error} - session is invalid
 * @returns {EmptyObject} - successful logout
 */
function requestAdminQuizQuestionRemove(session: string, quizId: number, questionId: number, v2: boolean = true): EmptyObject | Error {
  const options = {
    headers: {
      session: session
    },
    timeout: TIMEOUT_MS
  };

  const version = v2 ? 'v2' : 'v1';
  const res = request('DELETE', SERVER_URL + `/${version}/admin/quiz/${quizId}/question/${questionId}`, options);

  const responseBody = JSON.parse(res.body.toString());

  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * A function for authorise login and keep login fail and success record (helper)
 * @param {String} email
 * @param {String} password
 *
 * Validation rules:
 *  - Email address must exist
 *  - Email address and password must match
 *  - When login failed, numFailedPasswordsSinceLastLogin++
 *  - When login successful, numSuccessfulLogins++, numFailedPasswordsSinceLastLogin reset to 0
 *
 * @returns {AdminAuthLoginResponse} session if successful
 * @returns {Error} if invalid email/password
 */
function requestAdminAuthLogin(email: string, password: string): { session: string } | Error {
  const options = {
    json: { email, password },
    timeout: TIMEOUT_MS,
  };

  const res = request('POST', SERVER_URL + '/v1/admin/auth/login', options);
  const responseBody = JSON.parse(res.body.toString());

  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * Retrieves details about an admin user (helper)
 *
 * @param {Number} userId
 *
 * @returns {string} session
 * @returns {String} name
 * @returns {String} email
 * @returns {Number} numSuccessfulLogins
 * @returns {Number} numFailedPasswordsSinceLastLogin
 */
function requestAdminUserDetails(session: string): AdminUserDetailsResponse | Error {
  const options = {
    headers: { session },
    timeout: TIMEOUT_MS,
  };

  const res = request('GET', SERVER_URL + '/v1/admin/user/details', options);
  const responseBody = JSON.parse(res.body.toString());

  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * Updates the details of an admin user
 *
 * @param {string} session
 * @param {String} oldPassword
 * @param {String} nameFirst
 * @param {string} nameLast
 *
 * @returns {EmptyObject} - No return value
 */
function requestAdminUserDetailsUpdate(session: string, email: string, nameFirst: string, nameLast: string): EmptyObject | Error {
  const options = {
    headers: { session },
    timeout: TIMEOUT_MS,
    json: { session, email, nameFirst, nameLast }
  };

  const res = request('PUT', SERVER_URL + '/v1/admin/user/details', options);
  const responseBody = JSON.parse(res.body.toString());

  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * A function for updating user password (helper)
 * @param {string} session
 * @param {String} oldPassword
 * @param {String} newPassword
 *
 * Validation rules:
 *  - userId must exist
 *  - oldPassword must match
 *  - newPassword != oldPassword
 *  - newPassword >= 8 characters
 *  - newPassword must contain at least one letter and one number
 *  - newPassword must not in passwordHistory
 *
 * @returns {Object} - no return value (if success)
 */
function requestAdminUserPasswordUpdate(session: string, oldPassword: string, newPassword: string): EmptyObject | Error {
  const options = {
    headers: { session },
    json: { oldPassword, newPassword },
    timeout: TIMEOUT_MS,
  };

  const res = request('PUT', SERVER_URL + '/v1/admin/user/password', options);
  const responseBody = JSON.parse(res.body.toString());

  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * Starts a new game for a given quiz (helper)
 *
 * @param {string} session
 * @param {number} quizId
 * @param {number} [autoStartNum=1]
 *
 * @returns {{ gameId: number } | Error}
 */
function requestAdminQuizGameStart(session: string, quizId: number, autoStartNum: number = 0): { gameId: number } | Error {
  const options = {
    headers: { session },
    json: { autoStartNum },
    timeout: TIMEOUT_MS,
  };
  const res = request('POST', SERVER_URL + `/v1/admin/quiz/${quizId}/game/start`, options);
  const responseBody = JSON.parse(res.body.toString());
  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * Updates a game's state with an action (helper)
 *
 * @param {string} session
 * @param {number} quizId
 * @param {number} gameId
 * @param {string} action
 *
 * @returns {EmptyObject | Error}
 */
function requestAdminQuizGameUpdate(session: string, quizId: number, gameId: number, action: string): EmptyObject | Error {
  const options = {
    headers: { session },
    json: { action },
    timeout: TIMEOUT_MS,
  };
  const res = request('PUT', SERVER_URL + `/v1/admin/quiz/${quizId}/game/${gameId}`, options);
  const responseBody = JSON.parse(res.body.toString());
  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * Player joins a game lobby (helper)
 *
 * @param {number} gameId
 * @param {string} playerName
 *
 * @returns {{ playerId: number } | Error}
 */
function requestPlayerJoin(gameId: number, playerName: string): { playerId: number } | Error {
  const options = {
    json: { gameId, playerName },
    timeout: TIMEOUT_MS,
  };
  const res = request('POST', SERVER_URL + '/v1/player/join', options);
  const responseBody = JSON.parse(res.body.toString());
  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * Player submits answer(s) for the current question (helper)
 *
 * @param {number} playerId
 * @param {number} questionPosition
 * @param {number[]} answerIds
 *
 * @returns {EmptyObject | Error}
 */
function requestPlayerQuestionAnswer(playerId: number, questionPosition: number, answerIds: number[]): EmptyObject | Error {
  const options = {
    json: { answerIds },
    timeout: TIMEOUT_MS,
  };
  const res = request('PUT', SERVER_URL + `/v1/player/${playerId}/question/${questionPosition}/answer`, options);
  const responseBody = JSON.parse(res.body.toString());
  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * Checking the active and inactive games (helper)
 *
 * @param {string} session
 * @param {number} quizId
 *
 * @returns {AdminQuizGameListResponse | Error}
 */
function requestAdminQuizGameList(session: string, quizId: number): AdminQuizGameListResponse | Error {
  const options = {
    headers: {
      session: session
    },
    timeout: TIMEOUT_MS
  };

  const res = request('GET', SERVER_URL + `/v1/admin/quiz/${quizId}/games`, options);
  const responseBody = JSON.parse(res.body.toString());

  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

function requestAdminQuizGameStatus(session: string, quizId: number, gameId: number): AdminQuizGameStatusResponse | Error {
  const options = {
    headers: { session },
    timeout: TIMEOUT_MS,
  };
  const res = request('GET', SERVER_URL + `/v1/admin/quiz/${quizId}/game/${gameId}`, options);
  const responseBody = JSON.parse(res.body.toString());
  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * Get the aggregated results for a specific question that a player is involved in (HTTP helper)
 *
 * @param {number} playerId
 * @param {number} questionPosition
 *
 * @returns {PlayerQuestionResultsResponse | Error}
 */
function requestPlayerQuestionInfo(playerId: number, questionPosition: number): PlayerQuestionResultsResponse | Error {
  const res = request(
    'GET',
    SERVER_URL + `/v1/player/${playerId}/question/${questionPosition}`,
    { timeout: TIMEOUT_MS }
  );

  const responseBody = JSON.parse(res.body.toString());
  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * Get the aggregated results for a specific question that a player is involved in (HTTP helper)
 *
 * @param {number} playerId
 * @param {number} questionPosition
 *
  @returns {PlayerQuestionResultsResponse | Error}
 */
function requestPlayerQuestionResults(playerId: number, questionPosition: number): PlayerQuestionResultsResponse | Error {
  const options = {
    timeout: TIMEOUT_MS,
  };

  const res = request('GET', SERVER_URL + `/v1/player/${playerId}/question/${questionPosition}/results`, options);

  const responseBody = JSON.parse(res.body.toString());
  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * Get the final aggregated results for a quiz game as admin (HTTP helper)
 *
 * @param {string} session
 * @param {number} quizId
 * @param {number} gameId
 *
 * @returns {GameResultsResponse | Error}
 */
function requestAdminQuizGameResults(session: string, quizId: number, gameId: number): GameResultsResponse | Error {
  const options = {
    timeout: TIMEOUT_MS,
    headers: {
      session,
    },
  };

  const res = request('GET', SERVER_URL + `/v1/admin/quiz/${quizId}/game/${gameId}/results`, options);

  const responseBody = JSON.parse(res.body.toString());
  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * Get the aggregated results for the whole game that a player is involved in (HTTP helper)
 *
 * @param {number} playerId
 *
 * @returns {GameResultsResponse | Error}
 */
function requestPlayerGameResults(playerId: number): GameResultsResponse | Error {
  const options = {
    timeout: TIMEOUT_MS,
  };

  const res = request('GET', SERVER_URL + `/v1/player/${playerId}/results`, options);

  const responseBody = JSON.parse(res.body.toString());
  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

/**
 * Get the status of a guest player that has already joined a game (helper)
 *
 * @param {number} playerId
 *
 * @returns {PlayerInfoResponse | Error}
 */
function requestPlayerInfo(playerId: number): PlayerInfoResponse | Error {
  const options = {
    timeout: TIMEOUT_MS,
  };
  const res = request('GET', SERVER_URL + `/v1/player/${playerId}`, options);

  const responseBody = JSON.parse(res.body.toString());
  expectResponseErrorStatusCode(responseBody, res.statusCode);
  return responseBody;
}

export { SERVER_URL, requestPlayerQuestionInfo, requestPlayerQuestionAnswer, requestPlayerJoin, requestAdminQuizGameUpdate, requestAdminQuizGameStart, requestClear, requestAdminAuthRegister, requestAdminQuizCreate, requestAdminAuthLogout, requestAdminQuizInfo, requestAdminQuizThumbnailUpdate, requestAdminQuizNameUpdate, requestAdminQuizDescriptionUpdate, requestAdminQuizList, requestAdminQuizRemove, requestAdminQuizQuestionCreate, requestAdminQuizQuestionUpdate, requestAdminQuizQuestionRemove, requestAdminUserPasswordUpdate, requestAdminUserDetails, requestAdminUserDetailsUpdate, requestAdminAuthLogin, requestAdminQuizGameList, requestAdminQuizGameStatus, requestPlayerQuestionResults, requestPlayerInfo, requestPlayerGameResults, requestAdminQuizGameResults };
