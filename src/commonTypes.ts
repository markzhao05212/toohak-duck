interface User {
  userId: number;
  nameFirst: string;
  nameLast: string;
  email: string;
  password: string;
  passwordHistory: string[];
  numFailedPasswordsSinceLastLogin: number;
  numSuccessfulLogins: number;
}

interface Quiz {
  quizId: number;
  userId: number;
  name: string;
  timeCreated: number;
  timeLastEdited: number;
  description: string;
  thumbnailUrl?: string;
  questions: Question[];
}

interface AnswerOption {
  answerId: number;
  answer: string;
  correct: boolean;
  colour?: string;
}

interface Question {
  questionId: number;
  question: string;
  timeLimit: number;
  points: number;
  answerOptions: AnswerOption[];
  thumbnailUrl: string;
}

interface Error {
  error: string;
  message: string;
}

enum GameState {
  LOBBY = 'LOBBY',
  QUESTION_COUNTDOWN = 'QUESTION_COUNTDOWN',
  QUESTION_OPEN = 'QUESTION_OPEN',
  QUESTION_CLOSE = 'QUESTION_CLOSE',
  ANSWER_SHOW = 'ANSWER_SHOW',
  FINAL_RESULTS = 'FINAL_RESULTS',
  END = 'END'
}

enum GameAction {
  NEXT_QUESTION = 'NEXT_QUESTION',
  SKIP_COUNTDOWN = 'SKIP_COUNTDOWN',
  GO_TO_ANSWER = 'GO_TO_ANSWER',
  GO_TO_FINAL_RESULTS = 'GO_TO_FINAL_RESULTS',
  CLOSE_QUESTION = 'CLOSE_QUESTION', // pseudoaction triggered when countdown is done
  END = 'END'
}

interface Player {
  playerId: number;
  name: string;
}

interface PlayerAnswer {
  answerTime: number;
  answerIds: number[];
}

interface Game {
  gameId: number;
  state: GameState;
  atQuestion: number; // The current question that has been advanced to in the quiz, where 1 is the first question. If the quiz is in either LOBBY, FINAL_RESULTS, or END state then the value is 0.
  players: Player[];
  playerAnswers: Map<number, PlayerAnswer[]>; // playerId to array of their answers. array is sized when joining
  questionOpenTime: number;
  quiz: Quiz;
  autostartFunc: () => void; // function to run to check and execute autostart
}

interface DataStore {
  nextUserId: number;
  nextQuizId: number;
  nextQuestionId: number;
  nextAnswerId: number;
  nextGameId: number;
  nextPlayerId: number;
  users: User[];
  quizzes: Quiz[];
  games: Game[];
  sessions: Map<string, number>;
}

type EmptyObject = Record<string, never>;

export { User, Quiz, Error, DataStore, Question, AnswerOption, Player, PlayerAnswer, GameAction, GameState, Game };
export type { EmptyObject };
