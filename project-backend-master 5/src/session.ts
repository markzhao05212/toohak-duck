import { getData } from './dataStore';
import { ToohakError } from './toohakError';

const SESSION_TOKEN_MAX: number = 100000000;

/**
 * Generate a unique session token that does not exist in the session map
 * @returns {string} the session token
 */
function generateUniqueSessionToken(): string {
  let token;
  do {
    token = Math.floor(Math.random() * SESSION_TOKEN_MAX).toString();
  } while (getData().sessions.has(token));

  return token;
}

/**
 * Creates a session for a user. Adds session token to datastore and retuns the token
 * this does not check whether the user exists!
 * @param {number} userId
 * @returns {string} - the session token
 */
function createSession(userId: number): string {
  const data = getData();

  const token = generateUniqueSessionToken();
  data.sessions.set(token, userId);

  return token;
}

/**
 * Removes a session token for a user
 * @param {number} userId
 * @param {string} sessionToken
 */
function removeSession(userId: number, sessionToken: string): void {
  const data = getData();

  // session not found
  const sessionUserId = getUserFromSession(sessionToken);

  // session not found for user
  if (sessionUserId !== userId) {
    throw new ToohakError('UNAUTHORISED', 'cannot remove session beloning to different user');
  }

  data.sessions.delete(sessionToken);
}

/**
 * Looks up a user from a session id
 * @param {string} sessionToken
 * @returns {number} - the userId
 */
function getUserFromSession(sessionToken: string): number {
  const userId = getData().sessions.get(sessionToken);
  if (!userId) {
    throw new ToohakError('UNAUTHORISED', 'invalid session');
  }
  return userId;
}

export { generateUniqueSessionToken, createSession, removeSession, getUserFromSession };
