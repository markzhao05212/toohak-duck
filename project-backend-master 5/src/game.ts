import { EmptyObject, GameAction, GameState, Game, Player, PlayerAnswer } from './commonTypes';
import { getData } from './dataStore';
import { findGameById, MAX_ACTIVE_GAMES, MAX_AUTOSTART_NUM, VALID_PLAYER_NAME_REGEX, findGame, GAME_FSM_TABLE, COUNTDOWN_TIME_MS, findGameByPlayerId, createGameResult, createQuestionResult } from './gameHelper';
import { AdminQuizGameListResponse, AdminQuizGameStartResponse, AdminQuizGameStatusResponse, GameResultsResponse, PlayerJoinResponse, PlayerInfoResponse, PlayerQuestionInfoResponse, PlayerQuestionResultsResponse, GameTransition } from './gameTypes';
import { findQuizById, getTimestamp } from './quizHelper';
import { getUserFromSession } from './session';
import { ToohakError } from './toohakError';
import { adminQuizInfo } from './quiz';

import { findUserById } from './authHelper';
import { getTimers, getPendingCountdownTimers, getPendingQuestionTimers } from './timers';

/** GET /v1/admin/quiz/:quizid/games
 *
 * @param {String} session - user session
 * @param {Number} quizId - The ID of the quiz.
 *
 * @returns {AdminQuizGameListResponse | Error}
 */
function adminQuizGameList(session: string, quizId: number): AdminQuizGameListResponse {
  const userId = getUserFromSession(session);
  findUserById(userId);

  const quiz = findQuizById(quizId);
  if (quiz === undefined || quiz.userId !== userId) {
    throw new ToohakError('INVALID_QUIZ_ID', 'Quiz ID does not refer to a valid quiz or Quiz ID does not refer to a quiz that this user owns.');
  }

  const gamesForQuiz = getData().games.filter(game => game.quiz.quizId === quizId && quiz.userId === userId);
  const activeGames = gamesForQuiz.filter(g => g.state !== GameState.END).map(g => g.gameId);
  const inactiveGames = gamesForQuiz.filter(g => g.state === GameState.END).map(g => g.gameId);

  return {
    activeGames: activeGames,
    inactiveGames: inactiveGames
  };
}

/** create a game
 * POST /v1/admin/quiz/:quizid/game/start
 * @param {string} session
 * @param {number} quizId
 * @param {number} autoStartNum - need this number of players to start <= 50
 * @returns {AdminQuizGameStartResponse}
 */
function adminQuizGameStart(session: string, quizId: number, autoStartNum: number): AdminQuizGameStartResponse {
  if (autoStartNum > MAX_AUTOSTART_NUM) {
    throw new ToohakError('INVALID_GAME', 'autostart num is too large');
  }

  const userId = getUserFromSession(session);
  findUserById(userId);

  const quiz = findQuizById(quizId);

  if (userId !== quiz.userId) {
    throw new ToohakError('INVALID_QUIZ_ID', 'quiz is not owned by user');
  }

  const data = getData();

  const activeGameCount = adminQuizGameList(session, quizId).activeGames.length;

  if (activeGameCount + 1 > MAX_ACTIVE_GAMES) {
    throw new ToohakError('MAX_ACTIVATE_GAMES', 'too many active games from the quiz');
  }

  // check if quiz is empty
  if (quiz.questions.length === 0) {
    throw new ToohakError('QUIZ_IS_EMPTY', 'quiz has no questoins');
  }

  // perform a deep copy
  const quizCopy = JSON.parse(JSON.stringify(quiz));

  const gameId = data.nextGameId++;

  // this is a hack but it means i dont have to refactor the game update
  const autoStartFunc = () => {
    if (autoStartNum > 0 && findGameById(gameId).players.length >= autoStartNum) {
      console.log('autostarting');
      adminQuizGameUpdate(session, quizId, gameId, GameAction.NEXT_QUESTION);
    }
  };

  const game: Game = {
    gameId: gameId,
    state: GameState.LOBBY, // starts in LOBBY
    atQuestion: 0, // should be zero if in LOBBY, FINAL_RESULTS, END states
    players: [],
    playerAnswers: new Map<number, PlayerAnswer[]>(),
    questionOpenTime: 0,
    quiz: quizCopy,
    autostartFunc: autoStartFunc
  };

  data.games.push(game);

  return {
    gameId: game.gameId
  };
}
/** PUT /v1/admin/quiz/:quizid/game/:gameid
 * update the state of a game using an action
 * @param {string} session
 * @param {number} quizId
 * @param {number} gameId
 * @param {string} action
 * @returns {EmptyObject}
 */
function adminQuizGameUpdate(session: string, quizId: number, gameId: number, action: string): EmptyObject {
  const userId = getUserFromSession(session);

  const game = findGame(userId, gameId, quizId);

  // check if action is valid
  if (!Object.values(GameAction).includes(action as GameAction)) {
    throw new ToohakError('INVALID_ACTION', 'action does not exist');
  }

  const transition = GAME_FSM_TABLE.find((t: GameTransition) => {
    return t.stateFrom === game.state && GameAction[t.action] === action;
  });

  if (!transition) {
    throw new ToohakError('INCOMPATIBLE_GAME_STATE', 'no state transition exists');
  }

  const timers = getTimers();

  const pendingCountdownTimers = getPendingCountdownTimers();
  const pendingQuestionTimers = getPendingQuestionTimers();

  const countdownTimerId = pendingCountdownTimers.get(gameId);
  const questionTimerId = pendingQuestionTimers.get(gameId);

  // delete countdown timer for the game
  const clearCountdownTimer = () => {
    if (!countdownTimerId) return;
    timers.clear(countdownTimerId);
    pendingCountdownTimers.delete(gameId);
  };

  // delete question timer for the game
  const clearQuestionTimer = () => {
    if (!questionTimerId) return;
    timers.clear(questionTimerId);
    pendingQuestionTimers.delete(gameId);
  };

  // schedule the countdown timer for the game
  const scheduleCountdownTimer = () => {
    const timerId = timers.schedule(() => {
      adminQuizGameUpdate(session, quizId, gameId, GameAction.SKIP_COUNTDOWN);
      pendingCountdownTimers.delete(gameId);
    }, COUNTDOWN_TIME_MS);

    pendingCountdownTimers.set(gameId, timerId);
  };

  // schedule the question timer for them game
  const scheduleQuestionTimer = () => {
    const question = game.quiz.questions[game.atQuestion - 1];
    const questionTimerDuration = question.timeLimit * 1000;

    const timerId = timers.schedule(() => {
      game.state = GameState.QUESTION_CLOSE;
      pendingQuestionTimers.delete(gameId);
    }, questionTimerDuration);

    pendingQuestionTimers.set(gameId, timerId);
  };

  switch (transition.action) {
    case GameAction.SKIP_COUNTDOWN:
      // SKIP_COUNTDOWN cancels the countdown timer
      clearCountdownTimer();
      scheduleQuestionTimer();
      game.questionOpenTime = getTimestamp();
      break;

    case GameAction.NEXT_QUESTION:
      ++game.atQuestion;
      scheduleCountdownTimer();
      break;

    case GameAction.GO_TO_FINAL_RESULTS:
    case GameAction.END:
      // END stops all timers for the game
      clearCountdownTimer();
      clearQuestionTimer();

      game.atQuestion = 0; // END sets atQuestion to zero
      break;

    case GameAction.GO_TO_ANSWER:
      // stop question timer
      clearQuestionTimer();
      break;
  }

  game.state = transition.stateTo;

  return {};
}

/**
 * GET /v1/admin/quiz/:quizid/game/:gameid
 * get status of a game
 * @param {string} session
 * @param {number} quizId
 * @param {number} gameId
 * @returns {AdminQuizGameStatusResponse}
 */
function adminQuizGameStatus(session: string, quizId: number, gameId: number): AdminQuizGameStatusResponse {
  const userId = getUserFromSession(session);

  const game = findGame(userId, gameId, quizId);
  const quiz = adminQuizInfo(session, quizId);

  const playerNames = game.players.map((p: Player) => p.name).sort((a, b) => a.localeCompare(b));

  return {
    state: game.state,
    atQuestion: game.atQuestion,
    players: playerNames,
    metadata: quiz,
  };
}

/** GET /v1/admin/quiz/:quizid/game/:gameid/results
 * get results for a game
 * @param {string} session
 * @param {number} quizId
 * @param {number} gameId
 * @returns {GameResultsResponse}
 */
function adminQuizGameResults(session: string, quizId: number, gameId: number): GameResultsResponse {
  const game = findGame(getUserFromSession(session), gameId, quizId);

  return createGameResult(game);
}

/** POST /v1/player/join
 *
 * @param {number} gameId
 * @param {string} playerName
 * @returns {PlayerJoinResponse}
 */
function playerJoin(gameId: number, playerName: string): PlayerJoinResponse {
  const game = findGameById(gameId); // throws INVALID_GAME_ID

  if (game.state !== GameState.LOBBY) {
    throw new ToohakError('INCOMPATIBLE_GAME_STATE', 'cannot join if not in LOBBY state');
  }

  const otherPlayerWithSameName = game.players.find((player: Player) => {
    return player.name === playerName;
  });

  if (otherPlayerWithSameName !== undefined) {
    throw new ToohakError('INVALID_PLAYER_NAME', 'player name is not unique');
  }

  if (!VALID_PLAYER_NAME_REGEX.test(playerName)) {
    throw new ToohakError('INVALID_PLAYER_NAME', 'player name invalid chars');
  }

  const player = {
    playerId: getData().nextPlayerId++,
    name: playerName
  };

  game.players.push(player);

  // set answers to placeholder
  const placeholderAnswer: PlayerAnswer = { answerTime: 0, answerIds: [] };
  game.playerAnswers.set(player.playerId, Array(game.quiz.questions.length).fill(placeholderAnswer));

  // autostart
  game.autostartFunc();

  return {
    playerId: player.playerId
  };
}

/**
 * GET /v1/player/:playerid
 * @param {number} playerId - The ID of the player
 * @returns {PlayerInfoResponse} Player information including game state, number of questions, and current question
 * @throws ToohakError with INVALID_PLAYER_ID if player ID does not exist
 */
function playerInfo(playerId: number): PlayerInfoResponse {
  const data = getData();

  // Find the game that contains this player
  const game = data.games.find((game: Game) =>
    game.players.some((player: Player) => player.playerId === playerId)
  );

  if (!game) {
    throw new ToohakError('INVALID_PLAYER_ID', 'Player ID does not exist');
  }

  return {
    state: game.state,
    numQuestions: game.quiz.questions.length,
    atQuestion: game.atQuestion
  };
}

/** GET /v1/player/:playerid/question/:questionposition
 *
 * @param {number} playerId
 * @param {number} questionPosition
 * @returns {PlayerQuestionInfoResponse}
 */
function playerQuestionInfo(playerId: number, questionPosition: number): PlayerQuestionInfoResponse {
  const game = getData().games.find(g => g.players.some(p => p.playerId === playerId));
  if (!game) {
    throw new ToohakError('INVALID_PLAYER_ID', 'player not found');
  }

  if (
    game.state === GameState.LOBBY
    || game.state === GameState.QUESTION_COUNTDOWN
    || game.state === GameState.FINAL_RESULTS
    || game.state === GameState.END
  ) {
    throw new ToohakError('INCOMPATIBLE_GAME_STATE', 'game not in a compatible state');
  }

  if (questionPosition <= 0 || questionPosition !== game.atQuestion) {
    throw new ToohakError('INVALID_POSITION', 'invalid question position');
  }

  const idx = questionPosition - 1;
  const q = game.quiz.questions[idx];

  return {
    questionId: q.questionId,
    question: q.question,
    timeLimit: q.timeLimit,
    thumbnailUrl: q.thumbnailUrl,
    points: q.points,
    answerOptions: q.answerOptions.map(a => ({
      answerId: a.answerId,
      answer: a.answer,
      colour: a.colour,
      correct: a.correct,
    })),
  };
}

/** PUT /v1/player/:playerid/question/:questionposition/answer
 *
 * @param {number} playerId
 * @param {number} questionPosition
 * @param {number[]} answerIds
 * @returns {EmptyObject}
 */
function playerQuestionAnswer(playerId: number, questionPosition: number, answerIds: number[]): EmptyObject {
  const { games } = getData();
  const game = games.find(g => g.players.some(p => p.playerId === playerId));
  if (!game) {
    throw new ToohakError('INVALID_PLAYER_ID', 'player not found');
  }

  if (game.state !== GameState.QUESTION_OPEN) {
    throw new ToohakError('INCOMPATIBLE_GAME_STATE', 'question is not open');
  }

  if (questionPosition <= 0 || questionPosition !== game.atQuestion) {
    throw new ToohakError('INVALID_POSITION', 'invalid question position');
  }

  if (!Array.isArray(answerIds) || answerIds.length < 1) {
    throw new ToohakError('INVALID_ANSWER_IDS', 'no answer ids provided');
  }
  const uniq = new Set(answerIds);
  if (uniq.size !== answerIds.length) {
    throw new ToohakError('INVALID_ANSWER_IDS', 'duplicate answer ids');
  }

  const qIndex = game.atQuestion - 1;
  const question = game.quiz.questions[qIndex];
  const validIds = new Set<number>(question.answerOptions.map(a => a.answerId));
  if (!answerIds.every(id => validIds.has(id))) {
    throw new ToohakError('INVALID_ANSWER_IDS', 'answer id not in current question');
  }

  const arr = game.playerAnswers.get(playerId)!;

  arr[questionPosition - 1] = { answerTime: game.questionOpenTime - getTimestamp(), answerIds: [...answerIds] };

  return {};
}

/** GET /v1/player/:playerid/question/:questionposition/resulst
 *
 * @param {number} playerId
 * @param {number} questionPosition
 * @returns {PlayerQuestionResultsResponse}
 */
function playerQuestionResults(playerId: number, questionPosition: number): PlayerQuestionResultsResponse {
  const game = findGameByPlayerId(playerId);

  if (game.state !== GameState.ANSWER_SHOW) {
    throw new ToohakError('INCOMPATIBLE_GAME_STATE', 'game is not in ANSWER_SHOW state');
  }

  if (questionPosition <= 0 || questionPosition > game.quiz.questions.length) {
    throw new ToohakError('INVALID_POSITION', 'invalid question position for this game');
  }

  if (game.atQuestion !== questionPosition) {
    throw new ToohakError('INVALID_POSITION', 'game is not currently on this question');
  }

  const questionResults = createQuestionResult(game, questionPosition).questionResults;

  return questionResults;
}

/** GET /v1/player/:playerid/results
 *
 * @param {number} playerId
 * @returns {GameResultsResponse}
 */
function playerGameResults(playerId: number): GameResultsResponse {
  const game = findGameByPlayerId(playerId);

  return createGameResult(game);
}

export {
  adminQuizGameList,
  adminQuizGameStart,
  adminQuizGameUpdate,
  adminQuizGameStatus,
  adminQuizGameResults,
  playerJoin,
  playerInfo,
  playerQuestionInfo,
  playerQuestionAnswer,
  playerQuestionResults,
  playerGameResults,
};
