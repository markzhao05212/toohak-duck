import { getData } from './dataStore';
import { GameState, GameAction, GameTransition, GameResultsResponse, PlayerQuestionResultsResponse } from './gameTypes';
import { Game, Player, PlayerAnswer } from './commonTypes';
import { ToohakError } from './toohakError';
import { findQuizById } from './quizHelper';

// finite state machine representing transitions between states
const GAME_FSM_TABLE: GameTransition[] = [
  // LOBBY -> END, QUESTION_COUNTDOWN
  { stateFrom: GameState.LOBBY, stateTo: GameState.END, action: GameAction.END },
  { stateFrom: GameState.LOBBY, stateTo: GameState.QUESTION_COUNTDOWN, action: GameAction.NEXT_QUESTION },

  // QUESTION_COUNTDOWN -> END, QUESTION_OPEN
  { stateFrom: GameState.QUESTION_COUNTDOWN, stateTo: GameState.END, action: GameAction.END },
  { stateFrom: GameState.QUESTION_COUNTDOWN, stateTo: GameState.QUESTION_OPEN, action: GameAction.SKIP_COUNTDOWN },

  // QUESTION_OPEN -> END, QUESTION_CLOSE, ANSWER_SHOW
  { stateFrom: GameState.QUESTION_OPEN, stateTo: GameState.END, action: GameAction.END },
  { stateFrom: GameState.QUESTION_OPEN, stateTo: GameState.QUESTION_CLOSE, action: GameAction.CLOSE_QUESTION },
  { stateFrom: GameState.QUESTION_OPEN, stateTo: GameState.ANSWER_SHOW, action: GameAction.GO_TO_ANSWER },

  // QUESTION_CLOSE ->  END, QUESTION_COUNTDOWN, ANSWER_SHOW, FINAL_RESULTS
  { stateFrom: GameState.QUESTION_CLOSE, stateTo: GameState.END, action: GameAction.END },
  { stateFrom: GameState.QUESTION_CLOSE, stateTo: GameState.QUESTION_COUNTDOWN, action: GameAction.NEXT_QUESTION },
  { stateFrom: GameState.QUESTION_CLOSE, stateTo: GameState.ANSWER_SHOW, action: GameAction.GO_TO_ANSWER },
  { stateFrom: GameState.QUESTION_CLOSE, stateTo: GameState.FINAL_RESULTS, action: GameAction.GO_TO_FINAL_RESULTS },

  // ANSWER_SHOW -> END, QUESTION_COUNTDOWN, FINAL_RESULTS
  { stateFrom: GameState.ANSWER_SHOW, stateTo: GameState.END, action: GameAction.END },
  { stateFrom: GameState.ANSWER_SHOW, stateTo: GameState.QUESTION_COUNTDOWN, action: GameAction.NEXT_QUESTION },
  { stateFrom: GameState.ANSWER_SHOW, stateTo: GameState.FINAL_RESULTS, action: GameAction.GO_TO_FINAL_RESULTS },

  // FINAL_RESULTS -> END
  { stateFrom: GameState.FINAL_RESULTS, stateTo: GameState.END, action: GameAction.END },

  // pseudoaction: QUESTION_OPEN -> QUESTION_CLOSE
  { stateFrom: GameState.QUESTION_OPEN, stateTo: GameState.QUESTION_CLOSE, action: GameAction.CLOSE_QUESTION }
];

const MAX_AUTOSTART_NUM = 50;
const MAX_ACTIVE_GAMES = 10;

const COUNTDOWN_TIME_MS = 3 * 1000;

const VALID_PLAYER_NAME_REGEX = /^[a-zA-Z0-9 ]+$/;

/**
 * find game by id
 * throws INVALID_GAME_ID if not found
 * @param {number} gameId
 * @returns {Game}
 */
function findGameById(gameId: number): Game {
  const game = getData().games.find((game: Game) => {
    return game.gameId === gameId;
  });

  if (!game) {
    throw new ToohakError('INVALID_GAME_ID', 'invald game id');
  }
  return game;
}

/**
 * find game by userId, gameId and quizId
 * throws various exceptions
 * @param {number} userId
 * @param {number} gameId
 * @param {number} quizId
 * @returns {Game}
 */
function findGame(userId: number, gameId: number, quizId: number): Game {
  const game = findGameById(gameId);

  findQuizById(quizId);

  if (game.quiz.userId !== userId) {
    throw new ToohakError('INVALID_QUIZ_ID', 'user does not own the quiz');
  }

  if (game.quiz.quizId !== quizId) {
    throw new ToohakError('INVALID_GAME_ID', 'game does not refer to the correct quiz');
  }

  return game;
}

/**
 * find a game by the playerId, throws INVALID_PLAYER_ID
 * @param {number} playerId
 * @returns {Game}
 */
function findGameByPlayerId(playerId: number): Game {
  const game = getData().games.find((game: Game) =>
    game.players.some((player: Player) => player.playerId === playerId)
  );

  if (!game) {
    throw new ToohakError('INVALID_PLAYER_ID', 'player not found');
  }

  return game;
}

/** creates the question result for playerQuestionResult, playerGameResult and adminQuizGameResult
 * also calculate player scores
 * does no error checking
 * @param {Game} game
 * @param {number} questionPosition
 * @returns {PlayerQuestionResultsResponse}
 */
function createQuestionResult(game: Game, questionPosition: number): { questionResults: PlayerQuestionResultsResponse; score: Map<number, number> } {
  const index = questionPosition - 1;
  const question = game.quiz.questions[index];

  const correctIds = new Set<number>(question.answerOptions.filter(option => option.correct).map(option => option.answerId));

  const playerScores = new Map<number, number>();

  // player answer and correct answer id sets must be equal
  const isPlayerAnswerCorrect = (answer: PlayerAnswer): boolean => {
    const playerAnswerIds = new Set<number>(answer.answerIds);

    // cannot be correct if answers have different number of correct answers
    if (playerAnswerIds.size !== correctIds.size) {
      return false;
    }

    for (const answerId of correctIds) {
      if (!playerAnswerIds.has(answerId)) {
        return false;
      }
    }
    return true;
  };

  const correctResponses: { playerId: number; name: string; answerTime: number }[] = [];

  let totalAnswerTime = 0; // aggregate time in seconds of players who got it correct
  let numAttempted = 0; // number of players who attempted
  const totalPlayers = game.players.length;

  for (const player of game.players) {
    const playerAnswer = (game.playerAnswers.get(player.playerId) as PlayerAnswer[])[questionPosition - 1];
    playerScores.set(player.playerId, 0);

    // empty answer id indicate its not attempted
    if (playerAnswer.answerIds.length > 0) {
      numAttempted++;

      if (isPlayerAnswerCorrect(playerAnswer)) {
        correctResponses.push({
          playerId: player.playerId,
          name: player.name,
          answerTime: playerAnswer.answerTime
        });
        totalAnswerTime += playerAnswer.answerTime;
      }
    }
  }

  // sort responses to get the fastest and compute score
  correctResponses.sort((a, b) => a.answerTime - b.answerTime);

  for (let i = 0; i < correctResponses.length; ++i) {
    const rank = i + 1;
    const factor = 1 / rank;
    const resp = correctResponses[i];
    playerScores.set(resp.playerId, Math.round(factor * question.points));
  }

  const averageAnswerTime = numAttempted === 0 ? 0 : Math.round(totalAnswerTime / numAttempted);
  const percentCorrect = Math.round((correctResponses.length / totalPlayers) * 100);

  // player names are sorted by ascending alphabetical order
  const playersCorrect: string[] = correctResponses.map(resp => resp.name).sort((a, b) => a.localeCompare(b));

  return {
    questionResults: {
      questionId: question.questionId,
      playersCorrect,
      averageAnswerTime,
      percentCorrect,
    },
    score: playerScores
  };
}

/** create game result for adminQuizGameResult and playerGameResult
 * throws ToohakError INCOMPATIBLE_GAME_STATE if not in final state
 * @param {Game} game
 * @returns {GameResultsResponse} the game result
*/
function createGameResult(game: Game): GameResultsResponse {
  if (game.state !== GameState.FINAL_RESULTS) {
    throw new ToohakError('INCOMPATIBLE_GAME_STATE', 'game must be in FINAL_RESULTS state');
  }

  const playerScores = new Map<number, number>();

  for (const player of game.players) {
    playerScores.set(player.playerId, 0);
  }

  const results: GameResultsResponse = {
    usersRankedByScore: [],
    questionResults: []
  };

  // for each question
  for (let i = 1; i <= game.quiz.questions.length; ++i) {
    const { questionResults, score } = createQuestionResult(game, i);

    results.questionResults.push(questionResults);

    // update user scores
    for (const player of game.players) {
      const thisScore = score.get(player.playerId) as number;
      const oldScore = playerScores.get(player.playerId) as number;

      playerScores.set(player.playerId, thisScore + oldScore);
    }
  }

  // create users ranked by score
  for (const player of game.players) {
    results.usersRankedByScore.push(
      {
        playerName: player.name,
        score: playerScores.get(player.playerId) as number
      }
    );
  }

  // sort in descending order
  results.usersRankedByScore.sort((a, b) => {
    return b.score - a.score;
  });

  return results;
}

export {
  findGameById, findGame, findGameByPlayerId, createQuestionResult, createGameResult,
  GAME_FSM_TABLE, MAX_AUTOSTART_NUM, MAX_ACTIVE_GAMES, VALID_PLAYER_NAME_REGEX, COUNTDOWN_TIME_MS
};
