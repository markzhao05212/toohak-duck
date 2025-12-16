import { AdminQuizInfoResponse } from './quizTypes';
import { AnswerOption, Player, Game, GameState, GameAction } from './commonTypes';

// interface GameTransitionPredicate {
//   (gameId: number): boolean;
// }

interface GameTransition {
  stateFrom: GameState;
  stateTo: GameState;
  action: GameAction;
  // predicate: GameTransitionPredicate | undefined;
  // effect: GameTransitionEffect | undefined;
}

interface PlayerAnswer {
  answerTime: number;
  answerIds: number[];
}

interface AdminQuizGameListResponse {
  activeGames: number[];
  inactiveGames: number[];
}

interface AdminQuizGameStartResponse {
  gameId: number;
}

// identical to game but uses array of string for players instead
interface AdminQuizGameStatusResponse {
  state: GameState;
  atQuestion: number;
  players: string[];
  metadata: AdminQuizInfoResponse;
}

interface PlayerJoinResponse {
  playerId: number;
}

interface PlayerInfoResponse {
  state: GameState;
  numQuestions: number;
  atQuestion: number;
}

interface PlayerQuestionInfoResponse {
  questionId: number;
  question: string;
  timeLimit: number;
  points: number;
  answerOptions: AnswerOption[];
  thumbnailUrl?: string;
}

interface PlayerQuestionResultsResponse {
  questionId: number;
  playersCorrect: string[];
  averageAnswerTime: number;
  percentCorrect: number;
}

interface GameResultsResponse {
  usersRankedByScore: {
    playerName: string;
    score: number;
  }[];
  questionResults: PlayerQuestionResultsResponse[];
}

export {
  GameState, GameAction, GameTransition, PlayerAnswer, Player, Game,
  AdminQuizGameListResponse, AdminQuizGameStartResponse, AdminQuizGameStatusResponse, PlayerJoinResponse, PlayerInfoResponse, PlayerQuestionInfoResponse, PlayerQuestionResultsResponse, GameResultsResponse
};
