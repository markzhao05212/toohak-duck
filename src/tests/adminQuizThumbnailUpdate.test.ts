import { AdminQuizCreateResponse, AdminQuizInfoResponse } from '../quizTypes';
import { AdminAuthRegisterResponse } from '../authTypes';
import { requestAdminQuizThumbnailUpdate, requestAdminQuizCreate, requestAdminQuizInfo, requestAdminAuthRegister, requestClear } from './helper';
import slync from 'slync';

describe('requestAdminQuizThumbnailUpdate', () => {
  let session1: string;
  let session2: string;
  let quizId: number;

  let invalidSession: string;
  let invalidQuizId: number;

  beforeEach(() => {
    requestClear();

    session1 = (requestAdminAuthRegister('foo@example.com', 'password1', 'Foo', 'Bar') as AdminAuthRegisterResponse).session;

    session2 = (requestAdminAuthRegister('bar@example.com', 'password1', 'Bar', 'Man') as AdminAuthRegisterResponse).session;

    quizId = (requestAdminQuizCreate(session1, 'quiz1', '') as AdminQuizCreateResponse).quizId;

    invalidQuizId = quizId + 1;
    invalidSession = 'abcdefg';
  });
  describe('Success Cases', () => {
    test ('requestAdminQuizThumbnailUpdate successful with jpg ending', () => {
      const response = requestAdminQuizThumbnailUpdate(session1, quizId, 'http://google.com/some/image/path.jpg');
      expect(response).toStrictEqual({});
    });

    test ('requestAdminQuizThumbnailUpdate successful with jpeg ending', () => {
      const response = requestAdminQuizThumbnailUpdate(session1, quizId, 'http://google.com/some/image/path.jpeg');
      expect(response).toStrictEqual({});
    });

    test ('requestAdminQuizThumbnailUpdate successful with png ending', () => {
      const response = requestAdminQuizThumbnailUpdate(session1, quizId, 'http://google.com/some/image/path.png');
      expect(response).toStrictEqual({});
    });
  });

  describe('Error Cases', () => {
    describe('INVALID_THUMBNAIL cases', () => {
      test ('Invalid starting of url', () => {
        const response = requestAdminQuizThumbnailUpdate(session1, quizId, 'tp://google.com/some/image/path.jpg');
        expect(response).toStrictEqual({ error: 'INVALID_THUMBNAIL', message: expect.any(String) });
      });

      test ('Invalid ending of url', () => {
        const response = requestAdminQuizThumbnailUpdate(session1, quizId, 'tp://google.com/some/image/path.badEnding');
        expect(response).toStrictEqual({ error: 'INVALID_THUMBNAIL', message: expect.any(String) });
      });
    });

    describe('UNAUTHORISED cases', () => {
      test ('session1 is not a valid user', () => {
        const response = requestAdminQuizThumbnailUpdate(invalidSession, quizId, 'http://google.com/some/image/path.jpg');
        expect(response).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
      });
    });

    describe('INVALID_QUIZ_ID cases', () => {
      test ('Quiz ID does not refer to a valid quiz.', () => {
        const response = requestAdminQuizThumbnailUpdate (session1, invalidQuizId, 'http://google.com/some/image/path.jpg');
        expect(response).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
      });

      test ('Quiz ID does not refer to a quiz that this user owns.', () => {
        const response = requestAdminQuizThumbnailUpdate (session2, quizId, 'http://google.com/some/image/path.jpg');
        expect(response).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
      });
    });

    describe('Side Effects', () => {
      test.skip('updates thumbnail & bumps timeLastEdited', () => {
        const beforeRes = requestAdminQuizInfo(session1, quizId) as AdminQuizInfoResponse;

        slync(1500);

        const r = requestAdminQuizThumbnailUpdate(session1, quizId, 'http://google.com/some/image/path.jpg');
        expect(r).toStrictEqual({});
        const afterRes = requestAdminQuizInfo(session1, quizId) as AdminQuizInfoResponse;

        expect(afterRes.timeLastEdited).toBeGreaterThan(beforeRes.timeLastEdited);
      });
    });
  });
});
