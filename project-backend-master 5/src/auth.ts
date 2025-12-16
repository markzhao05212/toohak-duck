import { getData } from './dataStore';
import validator from 'validator';

import { findUserById, findUserByEmail, passwordHasValidLength, passwordHasLetterAndNumber, nameHasValidCharacters, nameHasValidLength, hashPassword } from './authHelper';
import { User, DataStore, EmptyObject } from './commonTypes';
import { AdminAuthRegisterResponse, AdminUserDetailsResponse, AdminAuthLoginResponse } from './authTypes';

import { createSession, getUserFromSession, removeSession } from './session';
import { ToohakError } from './toohakError';

/**
 * Retrieves details about an admin user.
 *
 * @param {Number} userId
 *
 * @returns {string} session
 * @returns {String} name
 * @returns {String} email
 * @returns {Number} numSuccessfulLogins
 * @returns {Number} numFailedPasswordsSinceLastLogin
 */
function adminUserDetails(session: string): AdminUserDetailsResponse {
  const userId = getUserFromSession(session);

  // Find the user with the given userId
  const user = findUserById(userId);

  // Return user details
  return {
    user: {
      userId: user.userId,
      name: `${user.nameFirst} ${user.nameLast}`,
      email: user.email,
      numSuccessfulLogins: user.numSuccessfulLogins,
      numFailedPasswordsSinceLastLogin: user.numFailedPasswordsSinceLastLogin,
    }
  };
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

function adminUserDetailsUpdate(session: string, email: string, nameFirst: string, nameLast: string): EmptyObject {
  const userId = getUserFromSession(session);

  // If user not found, return error
  const user = findUserById(userId);

  // Check email format is valid
  if (!validator.isEmail(email)) {
    throw new ToohakError('INVALID_EMAIL', 'Email does not satisfy validator.isEmail'); // TODO uncovered
  }

  // Email is currently used by another user (excluding the current authorised user)
  const userWithNewEmail = findUserByEmail(email);
  if (userWithNewEmail && userWithNewEmail.userId !== userId) {
    throw new ToohakError('INVALID_EMAIL', 'email is not unique (another user already has this email)');
  }

  // first name must only contain previously mentioned chars
  if (!nameHasValidCharacters(nameFirst)) {
    throw new ToohakError('INVALID_FIRST_NAME', 'first name must only contain uppercase letters, lowercase letters, apostrophes, hyphens and spaces');
  }

  // last name must only contain previously mentioned chars
  if (!nameHasValidCharacters(nameLast)) {
    throw new ToohakError('INVALID_LAST_NAME', 'last name must only contain uppercase letters, lowercase letters, apostrophes, hyphens and spaces');
  }

  // first name must be between 2 and 20 characters inclusive
  if (!nameHasValidLength(nameFirst)) {
    throw new ToohakError('INVALID_FIRST_NAME', 'First name must be between 2 and 20 characters inclusive');
  }

  // first name must be between 2 and 20 characters inclusive
  if (!nameHasValidLength(nameLast)) {
    throw new ToohakError('INVALID_LAST_NAME', 'Last name must be between 2 and 20 characters inclusive');
  }

  // now its valid, then we modify the user in the object
  user.email = email;
  user.nameFirst = nameFirst;
  user.nameLast = nameLast;

  return {};
}

/**
 * A function for authorise login and keep login fail and success record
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

function adminAuthLogin(email: string, password: string): AdminAuthLoginResponse {
  const user = findUserByEmail(email);

  // email not exist
  if (!user) {
    throw new ToohakError('INVALID_CREDENTIALS', 'Email address does not exist');
  }

  // wrong password(or email address)
  if (user.password !== hashPassword(password)) {
    user.numFailedPasswordsSinceLastLogin += 1;
    throw new ToohakError('INVALID_CREDENTIALS', 'Password and email are not match');
  }

  // success
  user.numSuccessfulLogins += 1;
  user.numFailedPasswordsSinceLastLogin = 0;

  // create new session
  const session = createSession(user.userId);

  return { session: session };
}

/**
 * Register an admin user
 * @param {String} email
 * @param {String} password
 * @param {String} nameFirst
 * @param {string} nameLast
 *
 * @returns {AdminAuthRegisterResponse} - session if successful
 * @returns {Error} - if failed
 */
function adminAuthRegister(email: string, password: string, nameFirst: string, nameLast: string): AdminAuthRegisterResponse {
  // email must be valid
  if (!validator.isEmail(email)) {
    throw new ToohakError('INVALID_EMAIL', 'email format is invalid');
  }

  // email must be unique
  if (findUserByEmail(email) !== undefined) {
    throw new ToohakError('INVALID_EMAIL', 'email is not unique (another user already has this email)');
  }

  // password must be more than 8 characters
  if (!passwordHasValidLength(password)) {
    throw new ToohakError('INVALID_PASSWORD', 'password must be 8 or more characters long');
  }

  // password must have letter and number
  if (!passwordHasLetterAndNumber(password)) {
    throw new ToohakError('INVALID_PASSWORD', 'Password must contain at least 1 number and 1 letter');
  }

  // first name must only contain previously mentioned chars
  if (!nameHasValidCharacters(nameFirst)) {
    throw new ToohakError('INVALID_FIRST_NAME', 'first name must only contain uppercase letters, lowercase letters, apostrophes, hyphens and spaces');
  }

  // last name must only contain previously mentioned chars
  if (!nameHasValidCharacters(nameLast)) {
    throw new ToohakError('INVALID_LAST_NAME', 'last name must only contain uppercase letters, lowercase letters, apostrophes, hyphens and spaces');
  }

  // first name must be between 2 and 20 characters inclusive
  if (!nameHasValidLength(nameFirst)) {
    throw new ToohakError('INVALID_FIRST_NAME', 'First name must be between 2 and 20 characters inclusive');
  }

  // first name must be between 2 and 20 characters inclusive
  if (!nameHasValidLength(nameLast)) {
    throw new ToohakError('INVALID_LAST_NAME', 'Last name must be between 2 and 20 characters inclusive');
  }

  // now its valid, so we create the user object
  const data: DataStore = getData();

  const newUser: User = {
    userId: data.nextUserId++,
    nameFirst: nameFirst,
    nameLast: nameLast,
    email: email, // email is case insensitive
    password: hashPassword(password),
    passwordHistory: [hashPassword(password)],
    numFailedPasswordsSinceLastLogin: 0,
    numSuccessfulLogins: 1
  };

  data.users.push(newUser);

  const session = createSession(newUser.userId);

  return { session: session };
}

/**
 * A function for updating user password.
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
function adminUserPasswordUpdate(session: string, oldPassword: string, newPassword: string): EmptyObject {
  const userId = getUserFromSession(session);

  const user = findUserById(userId);

  // 1. User existence check is done in findUserById

  // 2. Old password check
  if (user.password !== hashPassword(oldPassword)) {
    throw new ToohakError('INVALID_OLD_PASSWORD', 'Old password is incorrect');
  }

  // 3. Same password check
  if (oldPassword === newPassword) {
    throw new ToohakError('INVALID_NEW_PASSWORD', 'Old password and new password are identical');
  }

  // 4. Length check
  if (!passwordHasValidLength(newPassword)) {
    throw new ToohakError('INVALID_NEW_PASSWORD', 'New password is less than 8 characters');
  }

  // 5. Contain both letters and numbers check
  if (!passwordHasLetterAndNumber(newPassword)) {
    throw new ToohakError('INVALID_NEW_PASSWORD', 'Password must contain at least one letter and one number');
  }

  // 6. Not Reuse old password from historyPassword check
  if (user.passwordHistory.includes(hashPassword(newPassword))) {
    throw new ToohakError('INVALID_NEW_PASSWORD', 'New password has already been used before by this user');
  }

  // Update the password and store in passwordHistory
  user.password = hashPassword(newPassword);
  user.passwordHistory.push(hashPassword(newPassword));
  return {};
}

/**
 * Logout a user and remove their session
 * @param {string} session
 * @returns {Error} - session is invalid
 * @returns {EmptyObject} - successful logout
 */
function adminAuthLogout(session: string): EmptyObject {
  removeSession(getUserFromSession(session), session);

  return {};
}

export { adminAuthRegister, adminUserPasswordUpdate, adminUserDetails, adminAuthLogin, adminUserDetailsUpdate, adminAuthLogout };
