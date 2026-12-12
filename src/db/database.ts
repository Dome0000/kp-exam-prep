import Dexie, { type EntityTable } from 'dexie';
import type { ExamScoreReport } from '@/engine/scoring';

export interface LessonProgressRecord {
  id: string; // `${packId}::${lessonId}`
  packId: string;
  lessonId: string;
  completed: boolean;
  completedAt?: number;
  lastReadAt: number;
}

export interface QuestionAttemptRecord {
  id?: number;
  packId: string;
  questionId: string;
  subjectId: string;
  topicId: string;
  selectedAnswer: number;
  isCorrect: boolean;
  timeSpentMs: number;
  mode: 'practice' | 'mock' | 'placement' | 'srs' | 'generator';
  attemptedAt: number;
}

export interface BookmarkRecord {
  id: string; // `${packId}::${questionId}`
  packId: string;
  questionId: string;
  subjectId: string;
  topicId: string;
  createdAt: number;
}

export interface MistakeRecord {
  id: string; // `${packId}::${questionId}`
  packId: string;
  questionId: string;
  subjectId: string;
  topicId: string;
  wrongCount: number;
  lastWrongAt: number;
  resolved: boolean;
}

export interface SrsCardRecord {
  id: string; // `${packId}::${kind}::${itemId}`
  packId: string;
  kind: 'question' | 'flashcard';
  itemId: string;
  subjectId: string;
  topicId: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueAt: number;
  lastReviewedAt: number;
}

export interface MockExamSessionRecord {
  id: string;
  packId: string;
  examId: string;
  levelId: string;
  seed: number;
  status: 'in-progress' | 'completed';
  timerMode: 'strict' | 'pauseable';
  questionIds: string[];
  answers: Record<string, number>;
  itemTimeSpentMs: Record<string, number>;
  flaggedIds: string[];
  currentIndex: number;
  durationSeconds: number;
  remainingSeconds: number;
  startedAt: number;
  updatedAt: number;
  completedAt?: number;
  result?: ExamScoreReport;
}

export interface StudyDayRecord {
  dateKey: string; // YYYY-MM-DD
  questionsAnswered: number;
  lessonsCompleted: number;
  flashcardsReviewed: number;
  updatedAt: number;
}

export class KpExamPrepDB extends Dexie {
  lessonProgress!: EntityTable<LessonProgressRecord, 'id'>;
  questionAttempts!: EntityTable<QuestionAttemptRecord, 'id'>;
  bookmarks!: EntityTable<BookmarkRecord, 'id'>;
  mistakeBank!: EntityTable<MistakeRecord, 'id'>;
  srsCards!: EntityTable<SrsCardRecord, 'id'>;
  mockExams!: EntityTable<MockExamSessionRecord, 'id'>;
  studyDays!: EntityTable<StudyDayRecord, 'dateKey'>;

  constructor(name = 'kp-exam-prep-db-v2') {
    super(name);
    this.version(2).stores({
      lessonProgress: 'id, packId, lessonId, completed',
      questionAttempts: '++id, packId, questionId, subjectId, topicId, attemptedAt',
      bookmarks: 'id, packId, questionId, subjectId, createdAt',
      mistakeBank: 'id, packId, questionId, subjectId, topicId, resolved, lastWrongAt',
      srsCards: 'id, packId, kind, itemId, dueAt',
      mockExams: 'id, packId, examId, status, startedAt, completedAt',
      studyDays: 'dateKey, updatedAt',
    });
  }
}

export const db = new KpExamPrepDB();
