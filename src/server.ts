import express, { json, Request, Response } from 'express';
import morgan from 'morgan';
import config from './config.json';
import cors from 'cors';
import YAML from 'yaml';
import sui from 'swagger-ui-express';
import fs from 'fs';
import path from 'path';
import process from 'process';
import { adminAuthLogout, adminAuthRegister, adminUserDetails, adminUserDetailsUpdate, adminAuthLogin, adminUserPasswordUpdate } from './auth';
import { clear } from './other';
import { adminQuizInfo, adminQuizCreate, adminQuizNameUpdate, adminQuizDescriptionUpdate, adminQuizThumbnailUpdate, adminQuizList, adminQuizRemove, adminQuizQuestionUpdate, adminQuizQuestionCreate, adminQuizQuestionRemove } from './quiz';

import { ToohakError } from './toohakError';

import { adminQuizGameStart, adminQuizGameUpdate, playerJoin, adminQuizGameList, adminQuizGameStatus, playerQuestionAnswer, playerQuestionInfo, playerQuestionResults, playerGameResults, playerInfo, adminQuizGameResults } from './game';
import { loadData, saveData, PERSISTENT_SAVE_INTERVAL_MS } from './dataStore';

// Set up web app
const app = express();

// Use middleware that allows us to access the JSON body of requests
app.use(json());
// Use middleware that allows for access from other domains
app.use(cors());
// for logging errors (print to terminal)
app.use(morgan('dev'));

// for producing the docs that define the API
const file = fs.readFileSync(path.join(process.cwd(), 'swagger.yaml'), 'utf8');
app.get('/', (req: Request, res: Response) => res.redirect('/docs'));
app.use(
  '/docs',
  sui.serve,
  sui.setup(YAML.parse(file),
    { swaggerOptions: { docExpansion: config.expandDocs ? 'full' : 'list' } }
  ));

const PORT: number = parseInt(process.env.PORT || config.port);
const HOST: string = process.env.IP || '127.0.0.1';

// ====================================================================
//  ================= WORK IS DONE BELOW THIS LINE ===================
// ====================================================================

// load data and set interval
loadData();

setInterval(saveData, PERSISTENT_SAVE_INTERVAL_MS);

app.delete('/v1/clear', (req: Request, res: Response) => {
  clear();
  saveData(); // clear persistent storage

  res.json({});
});

app.post('/v1/admin/auth/register', (req: Request, res: Response) => {
  try {
    const result = adminAuthRegister(req.body.email, req.body.password, req.body.nameFirst, req.body.nameLast);
    res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      res.status(400).json(exception.toErrorMsg());
    }
  }
});

app.post('/v1/admin/auth/logout', (req: Request, res: Response) => {
  const session = req.headers.session as string;

  try {
    const result = adminAuthLogout(session);
    res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      res.status(401).json(exception.toErrorMsg());
    }
  }
});

// detail not done yet
app.get('/v1/admin/user/details', (req: Request, res: Response) => {
  const session = req.headers.session as string;

  try {
    const result = adminUserDetails(session);
    res.status(200).json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      if (exception.error === 'UNAUTHORISED') {
        res.status(401).json(exception.toErrorMsg());
      } else {
        res.status(400).json(exception.toErrorMsg());
      }
    }
  }
});

// not done yet
app.put('/v1/admin/user/details', (req: Request, res: Response) => {
  const sessionToken = req.headers.session as string;
  const { email, nameFirst, nameLast } = req.body;

  try {
    const userUpdate = adminUserDetailsUpdate(sessionToken, email, nameFirst, nameLast);
    res.status(200).json(userUpdate);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      if (exception.error === 'UNAUTHORISED') {
        res.status(401).json(exception.toErrorMsg());
      } else {
        res.status(400).json(exception.toErrorMsg());
      }
    }
  }
});

app.post('/v1/admin/quiz', (req: Request, res: Response) => {
  const session = req.headers.session as string;

  try {
    const result = adminQuizCreate(session, req.body.name, req.body.description);
    res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      const statusCode = exception.error === 'UNAUTHORISED' ? 401 : 400;
      res.status(statusCode).json(exception.toErrorMsg());
    }
  }
});

app.get('/v1/admin/quiz/list', (req: Request, res: Response) => {
  const session = req.headers.session as string;

  try {
    const result = adminQuizList(session);
    return res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      res.status(401).json(exception.toErrorMsg());
      return;
    }
  }
});

app.delete('/v1/admin/quiz/:quizid/question/:questionid', (req: Request, res: Response) => {
  const sessionToken = req.headers.session as string;
  const quizId = parseInt(req.params.quizid);
  const questionId = parseInt(req.params.questionid);

  try {
    const deleteResponse = adminQuizQuestionRemove(quizId, questionId, sessionToken, false); // v1 is false
    return res.json(deleteResponse);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      if (exception.error === 'INVALID_QUESTION_ID') {
        return res.status(400).json(exception.toErrorMsg());
      }
      if (exception.error === 'UNAUTHORISED') {
        return res.status(401).json(exception.toErrorMsg());
      }
      if (exception.error === 'INVALID_QUIZ_ID') {
        return res.status(403).json(exception.toErrorMsg());
      }
    }
  }
});

// v2
app.delete('/v2/admin/quiz/:quizid/question/:questionid', (req: Request, res: Response) => {
  const sessionToken = req.headers.session as string;
  const quizId = parseInt(req.params.quizid);
  const questionId = parseInt(req.params.questionid);

  try {
    const deleteResponse = adminQuizQuestionRemove(quizId, questionId, sessionToken);
    return res.json(deleteResponse);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      if (exception.error === 'INVALID_QUESTION_ID' || exception.error === 'ACTIVE_GAME_EXISTS') {
        return res.status(400).json(exception.toErrorMsg());
      }
      if (exception.error === 'UNAUTHORISED') {
        return res.status(401).json(exception.toErrorMsg());
      }
      if (exception.error === 'INVALID_QUIZ_ID') {
        return res.status(403).json(exception.toErrorMsg());
      }
    }
  }
});

app.get('/v1/admin/quiz/:quizid', (req: Request, res: Response) => {
  const session = req.headers.session as string;
  const quizId = Number(req.params.quizid);
  try {
    const result = adminQuizInfo(session, quizId);
    return res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      if (exception.error === 'UNAUTHORISED') {
        return res.status(401).json(exception.toErrorMsg());
      } else if (exception.error === 'INVALID_QUIZ_ID') {
        return res.status(403).json(exception.toErrorMsg());
      }
    }
  }
});

app.put('/v1/admin/quiz/:quizid/thumbnail', (req: Request, res: Response) => {
  const session = req.headers.session as string;
  const quizId = Number(req.params.quizid);
  const { thumbnailUrl } = req.body;
  try {
    const result = adminQuizThumbnailUpdate(session, quizId, thumbnailUrl);
    return res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      if (exception.error === 'UNAUTHORISED') {
        return res.status(401).json(exception.toErrorMsg());
      } else if (exception.error === 'INVALID_QUIZ_ID') {
        return res.status(403).json(exception.toErrorMsg());
      } else if (exception.error === 'INVALID_THUMBNAIL') {
        return res.status(400).json(exception.toErrorMsg());
      }
    }
  }
});

app.put('/v1/admin/quiz/:quizid/name', (req: Request, res: Response) => {
  const session = req.headers.session as string;
  const quizId = Number(req.params.quizid);
  const { name } = req.body;
  try {
    const result = adminQuizNameUpdate(session, quizId, name);
    return res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      if (exception.error === 'INVALID_QUIZ_NAME' || exception.error === 'DUPLICATE_QUIZ_NAME') {
        return res.status(400).json(exception.toErrorMsg());
      } else if (exception.error === 'UNAUTHORISED') {
        return res.status(401).json(exception.toErrorMsg());
      } else if (exception.error === 'INVALID_QUIZ_ID') {
        return res.status(403).json(exception.toErrorMsg());
      }
    }
  }
});

app.put('/v1/admin/quiz/:quizid/description', (req: Request, res: Response) => {
  const session = req.headers.session as string;
  const quizId = Number(req.params.quizid);
  const { description } = req.body;
  try {
    const result = adminQuizDescriptionUpdate(session, quizId, description);
    return res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      if (exception.error === 'INVALID_DESCRIPTION') {
        return res.status(400).json(exception.toErrorMsg());
      } else if (exception.error === 'UNAUTHORISED') {
        return res.status(401).json(exception.toErrorMsg());
      } else if (exception.error === 'INVALID_QUIZ_ID') {
        return res.status(403).json(exception.toErrorMsg());
      }
    }
  }
});

app.delete('/v1/admin/quiz/:quizid', (req: Request, res: Response) => {
  const session = req.headers.session as string;

  const quizId = Number(req.params.quizid);
  try {
    const result = adminQuizRemove(session, quizId, false); // v1 is false
    return res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      if (exception.error === 'UNAUTHORISED') {
        res.status(401).json(exception.toErrorMsg());
        return;
      }
      if (exception.error === 'INVALID_QUIZ_ID') {
        res.status(403).json(exception.toErrorMsg());
        return;
      }
    }
  }
});

app.delete('/v2/admin/quiz/:quizid', (req: Request, res: Response) => {
  const session = req.headers.session as string;

  const quizId = Number(req.params.quizid);
  try {
    const result = adminQuizRemove(session, quizId);
    return res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      if (exception.error === 'UNAUTHORISED') {
        res.status(401).json(exception.toErrorMsg());
        return;
      }
      if (exception.error === 'INVALID_QUIZ_ID') {
        res.status(403).json(exception.toErrorMsg());
        return;
      }
      if (exception.error === 'QUIZ_IN_PROGRESS' || exception.error === 'ACTIVE_GAME_EXISTS') {
        res.status(400).json(exception.toErrorMsg());
        return;
      }
    }
  }
});

app.post('/v1/admin/quiz/:quizid/question', (req: Request, res: Response) => {
  const session = req.headers.session as string;
  const quizId = Number(req.params.quizid);
  const body = req.body;

  try {
    const result = adminQuizQuestionCreate(session, quizId, body);
    return res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      if (exception.error === 'UNAUTHORISED') {
        return res.status(401).json(exception.toErrorMsg());
      }
      if (exception.error === 'INVALID_QUIZ_ID') {
        return res.status(403).json(exception.toErrorMsg());
      }
      return res.status(400).json(exception.toErrorMsg());
    }
  }
});

app.put('/v1/admin/quiz/:quizid/question/:questionid', (req: Request, res: Response) => {
  const session = req.headers.session as string;

  const quizId = Number(req.params.quizid);
  const questionId = Number(req.params.questionid);
  const body = req.body;

  try {
    const result = adminQuizQuestionUpdate(session, quizId, questionId, body);
    return res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      if (exception.error === 'UNAUTHORISED') {
        return res.status(401).json(exception.toErrorMsg());
      }
      if (exception.error === 'INVALID_QUIZ_ID') {
        return res.status(403).json(exception.toErrorMsg());
      }
      if (exception.error === 'INVALID_QUESTION_ID') {
        return res.status(400).json(exception.toErrorMsg());
      }
      // All other errors (INVALID_QUESTION, INVALID_ANSWERS, INVALID_TIMELIMIT, INVALID_THUMBNAIL)
      return res.status(400).json(exception.toErrorMsg());
    }
  }
});

app.post('/v1/admin/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body;

  try {
    const result = adminAuthLogin(email, password);
    return res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      if (exception.error === 'INVALID_CREDENTIALS') {
        return res.status(400).json(exception.toErrorMsg());
      }
    }
  }
});

app.put('/v1/admin/user/password', (req: Request, res: Response) => {
  const session = req.headers.session as string;

  const { oldPassword, newPassword } = req.body;

  try {
    const result = adminUserPasswordUpdate(session, oldPassword, newPassword);
    return res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      if (exception.error === 'UNAUTHORISED') {
        return res.status(401).json(exception.toErrorMsg());
      }

      return res.status(400).json(exception.toErrorMsg());
    }
  }
});

app.get('/v1/admin/quiz/:quizid/games', (req: Request, res: Response) => {
  const session = req.headers.session as string;

  const quizId = Number(req.params.quizid);
  try {
    const result = adminQuizGameList(session, quizId);
    return res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      if (exception.error === 'UNAUTHORISED') {
        return res.status(401).json(exception.toErrorMsg());
      } else if (exception.error === 'INVALID_QUIZ_ID') {
        return res.status(403).json(exception.toErrorMsg());
      }
    }
  }
});

app.post('/v1/admin/quiz/:quizid/game/start', (req: Request, res: Response) => {
  const quizId = parseInt(req.params.quizid);
  const session = req.headers.session as string;

  try {
    const result = adminQuizGameStart(session, quizId, req.body.autoStartNum);
    res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      const errObj = exception.toErrorMsg();

      if (exception.error === 'UNAUTHORISED') {
        res.status(401).json(errObj);
        return;
      }

      if (exception.error === 'INVALID_QUIZ_ID') {
        res.status(403).json(errObj);
        return;
      }

      res.status(400).json(errObj);
    }
  }
});

app.put('/v1/admin/quiz/:quizid/game/:gameid', (req: Request, res: Response) => {
  const quizId = parseInt(req.params.quizid);
  const gameId = parseInt(req.params.gameid);

  const session = req.headers.session as string;

  try {
    const result = adminQuizGameUpdate(session, quizId, gameId, req.body.action);
    res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      const errObj = exception.toErrorMsg();
      if (exception.error === 'UNAUTHORISED') {
        res.status(401).json(errObj);
        return;
      }

      if (exception.error === 'INVALID_QUIZ_ID') {
        res.status(403).json(errObj);
        return;
      }

      res.status(400).json(errObj);
    }
  }
});

app.post('/v1/player/join', (req: Request, res: Response) => {
  const { gameId, playerName } = req.body;

  try {
    const result = playerJoin(parseInt(gameId), playerName);
    res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      res.status(400).json(exception.toErrorMsg());
    }
  }
});

app.get('/v1/player/:playerid', (req: Request, res: Response) => {
  const playerId = parseInt(req.params.playerid);
  try {
    const infoPlayer = playerInfo(playerId);
    res.json(infoPlayer);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      res.status(400).json(exception.toErrorMsg());
    }
  }
});

app.get('/v1/admin/quiz/:quizid/game/:gameid', (req: Request, res: Response) => {
  const quizId = parseInt(req.params.quizid);
  const gameId = parseInt(req.params.gameid);

  const session = req.headers.session as string;

  try {
    const result = adminQuizGameStatus(session, quizId, gameId);
    res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      if (exception.error === 'UNAUTHORISED') {
        res.status(401).json(exception.toErrorMsg());
        return;
      }

      if (exception.error === 'INVALID_QUIZ_ID') {
        res.status(403).json(exception.toErrorMsg());
        return;
      }

      res.status(400).json(exception.toErrorMsg());
    }
  }
});

app.get('/v1/admin/quiz/:quizid/game/:gameid/results', (req, res) => {
  const quizId = Number(req.params.quizid);
  const gameId = Number(req.params.gameid);
  const session = req.headers.session as string;

  try {
    const result = adminQuizGameResults(session, quizId, gameId);
    return res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      if (exception.error === 'UNAUTHORISED') {
        return res.status(401).json(exception.toErrorMsg());
      }
      if (exception.error === 'INVALID_QUIZ_ID') {
        return res.status(403).json(exception.toErrorMsg());
      }
      if (exception.error === 'INVALID_GAME_ID' || exception.error === 'INCOMPATIBLE_GAME_STATE') {
        return res.status(400).json(exception.toErrorMsg());
      }
    }
  }
});

app.put('/v1/player/:playerid/question/:questionposition/answer', (req: Request, res: Response) => {
  const playerId = Number(req.params.playerid);
  const questionPosition = Number(req.params.questionposition);
  const { answerIds } = req.body as { answerIds: number[] };

  try {
    const result = playerQuestionAnswer(playerId, questionPosition, answerIds);
    return res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      return res.status(400).json(exception.toErrorMsg());
    }
  }
});

app.get('/v1/player/:playerid/question/:questionposition', (req: Request, res: Response) => {
  const playerId = Number(req.params.playerid);
  const questionPosition = Number(req.params.questionposition);

  try {
    const result = playerQuestionInfo(playerId, questionPosition);
    return res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      if (exception.error === 'INVALID_PLAYER_ID' || exception.error === 'INVALID_POSITION' || exception.error === 'INCOMPATIBLE_GAME_STATE') {
        return res.status(400).json(exception.toErrorMsg());
      }
    }
  }
});

app.get('/v1/player/:playerid/question/:questionposition/results', (req, res) => {
  const playerId = Number(req.params.playerid);
  const questionPosition = Number(req.params.questionposition);

  try {
    const result = playerQuestionResults(playerId, questionPosition);
    return res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      return res.status(400).json(exception.toErrorMsg());
    }
  }
});

app.get('/v1/player/:playerid/results', (req, res) => {
  const playerId = Number(req.params.playerid);

  try {
    const result = playerGameResults(playerId);
    return res.json(result);
  } catch (exception) {
    if (exception instanceof ToohakError) {
      if (exception.error === 'INVALID_PLAYER_ID' || exception.error === 'INCOMPATIBLE_GAME_STATE') {
        return res.status(400).json(exception.toErrorMsg());
      }
    }
  }
});

// ====================================================================
//  ================= WORK IS DONE ABOVE THIS LINE ===================
// ====================================================================

app.use((req: Request, res: Response) => {
  const message = `
    Route not found - This could be because:
      0. You have defined routes below (not above) this middleware in server.ts
      1. You have not implemented the route ${req.method} ${req.path}
      2. There is a typo in either your test or server, e.g. /posts/list in one
         and, incorrectly, /post/list in the other
      3. You are using 'npm start' (instead of 'npm run dev') to start your server and
         have forgotten to manually restart to load the new changes
      4. You've forgotten a leading slash (/), e.g. you have posts/list instead
         of /posts/list in your server.ts or test file
  `;

  res.status(404).json({ error: 'ROUTE_NOT_FOUND', message });
});

// start server
const server = app.listen(PORT, HOST, () => {
  // DO NOT CHANGE THIS LINE
  console.log(`⚡️ Server started on port ${PORT} at ${HOST}`);
});

// For coverage, handle Ctrl+C gracefully
process.on('SIGINT', () => {
  server.close(() => {
    saveData();
    console.log('Shutting down server gracefully.');
    process.exit();
  });
});
