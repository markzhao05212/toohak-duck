import fs from 'fs';
import { DataStore } from './commonTypes';

const PERSISTENT_STORE_FILENAME = 'toohak.json';
const PERSISTENT_SAVE_INTERVAL_MS = 5 * 1000;

const data: DataStore = {
  nextUserId: 1,
  nextQuizId: 1,
  nextQuestionId: 1,
  nextAnswerId: 1,
  nextGameId: 1,
  nextPlayerId: 1,
  users: [],
  quizzes: [],
  games: [],
  sessions: new Map<string, number>()
};

function getData(): DataStore {
  return data;
}

function saveData() {
  const serialisableData = {
    ...data,
    games: undefined, // exclude games
    sessions: Object.fromEntries(getData().sessions)
  };

  fs.writeFileSync(PERSISTENT_STORE_FILENAME, JSON.stringify(serialisableData, null, 2));
}

function loadData() {
  if (!fs.existsSync(PERSISTENT_STORE_FILENAME)) return;

  const fileContents = fs.readFileSync(PERSISTENT_STORE_FILENAME, 'utf-8');
  const parsed = JSON.parse(fileContents);

  // Restore values (excluding games)
  data.nextUserId = parsed.nextUserId ?? data.nextUserId;
  data.nextQuizId = parsed.nextQuizId ?? data.nextQuizId;
  data.nextQuestionId = parsed.nextQuestionId ?? data.nextQuestionId;
  data.nextAnswerId = parsed.nextAnswerId ?? data.nextAnswerId;
  data.nextGameId = parsed.nextGameId ?? data.nextGameId;
  data.nextPlayerId = parsed.nextPlayerId ?? data.nextPlayerId;
  data.users = parsed.users ?? [];
  data.quizzes = parsed.quizzes ?? [];
  data.sessions = new Map(Object.entries(parsed.sessions ?? {}));
}

export { getData, saveData, loadData, PERSISTENT_SAVE_INTERVAL_MS };
