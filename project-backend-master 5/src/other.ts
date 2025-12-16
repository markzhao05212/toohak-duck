import { getData } from './dataStore';
import type { DataStore, EmptyObject } from './commonTypes';
import { getTimers, getPendingQuestionTimers, getPendingCountdownTimers } from './timers';

/**
 *
 * @returns {Object}
 */
function clear(): EmptyObject {
  const data: DataStore = getData();

  data.nextUserId = 1;
  data.nextQuizId = 1;
  data.nextQuestionId = 1;
  data.nextAnswerId = 1;
  data.nextGameId = 1;
  data.nextPlayerId = 1;
  data.users = [];
  data.quizzes = [];
  data.games = [];
  data.sessions = new Map<string, number>();

  // clear timers
  getTimers().clearAll();
  getPendingCountdownTimers().clear();
  getPendingQuestionTimers().clear();

  return { };
}

export { clear };
