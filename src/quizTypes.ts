import { Question } from './commonTypes';

interface AdminQuizInfoResponse {
  quizId: number;
  name: string;
  timeCreated: number;
  timeLastEdited: number;
  description: string;
  numQuestions: number;
  questions: Question[];
  timeLimit: number;
  thumbnailUrl?: string;
}

interface AdminQuizCreateResponse {
  quizId: number;
}

interface AdminQuizListResponse {
  quizzes: {
    quizId: number;
    name: string;
  }[];
}

interface AdminQuizQuestionCreateBody {
  questionBody: {
    question: string;
    timeLimit: number;
    points: number;
    answerOptions: {
      answer: string;
      correct: boolean;
      colour?: string;
    }[];
    thumbnailUrl: string;
  };
}

interface AdminQuizQuestionUpdateBody {
  questionBody: {
    question: string;
    timeLimit: number;
    points: number;
    answerOptions: {
      answer: string;
      correct: boolean;
    }[];
    thumbnailUrl?: string;
  };
}

interface AdminQuizQuestionCreateResponse {
  questionId: number;
}

export { AdminQuizInfoResponse, AdminQuizCreateResponse, AdminQuizListResponse, AdminQuizQuestionCreateBody, AdminQuizQuestionUpdateBody, AdminQuizQuestionCreateResponse };
