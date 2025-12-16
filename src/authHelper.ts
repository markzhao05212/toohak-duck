import { getData } from './dataStore';

import { User } from './commonTypes';
import { createHash } from 'crypto';

const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 20;
const MIN_PASSWORD_LENGTH = 8;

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
  const user = getData().users.find(u => u.userId === userId)!; // user will always be defined as session is always valid
  // if (!user) {
  //   throw new ToohakError('UNAUTHORISED', 'user with userId does not exist');
  // }
  return user;
}

/** Find a user by email. Returns undefined if not found
 *
 * @param {String} email
 * @returns {User|undefined}
 */
function findUserByEmail(email: string): User | undefined {
  return getData().users.find(u => u.email === email);
}

/** Check if name is the correct length (between 2 and 20 characters)
 *
 * @param {String} name
 * @returns {Boolean}
 */
function nameHasValidLength(name: string): boolean {
  return name.length >= MIN_NAME_LENGTH && name.length <= MAX_NAME_LENGTH;
}

/** Check if password is the correct length (8 or more characters)
 *
 * @param {String} password
 * @returns {Boolean}
 */
function passwordHasValidLength(password: string): boolean {
  return password.length >= MIN_PASSWORD_LENGTH;
}

/** Check if name has only valid characters
 *
 * @param {String} name
 * @returns {Boolean}
 */
function nameHasValidCharacters(name: string): boolean {
  const isCharacterAllowedInName = (char: string) => {
    return isLetter(char) || char === '\'' || char === '-' || char === ' ';
  };

  return Array.from(name).every(isCharacterAllowedInName);
}

/** Check if password has letter and number (as its defined in the spec)
 *
 * @param {String} password
 * @returns {Boolean}
 */
function passwordHasLetterAndNumber(password: string): boolean {
  const charArray = Array.from(password);

  const hasLetter = charArray.find(c => isLetter(c)) !== undefined;
  const hasNumber = charArray.find(c => isNumber(c)) !== undefined;

  return hasLetter && hasNumber;
}

/**
 * hash password with SHA256 and return it as a hex string
 * @param {string} passsord
 * @returns {string}
 */
function hashPassword(passsord: string): string {
  return createHash('sha256').update(passsord).digest('hex');
}

export { MIN_NAME_LENGTH, MAX_NAME_LENGTH, MIN_PASSWORD_LENGTH, findUserByEmail, findUserById, nameHasValidCharacters, nameHasValidLength, passwordHasLetterAndNumber, passwordHasValidLength, hashPassword };
