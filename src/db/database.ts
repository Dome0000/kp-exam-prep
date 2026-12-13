import Dexie, { type EntityTable } from 'dexie';
import type { ExamScoreReport } from '@/engine/scoring';
import type { AgencyProfile } from '@/packs/schema';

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
  taxonomyTag?: string;
  selectedAnswer: number;
  isCorrect: boolean;
  timeSpentMs: number;
  mode: 'practice' | 'mock' | 'placement' | 'srs' | 'generator' | 'written-self-check';
  selfScore?: number;
  maxSelfScore?: number;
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

export interface MockPhaseSegment {
  phase: 'phase-a' | 'phase-b';
  labelTh: string;
  packId: string;
  examId?: string;
  profileId?: string;
  questionIds: string[];
  durationSeconds: number;
  remainingSeconds: number;
  completed: boolean;
}

export interface MockExamSessionRecord {
  id: string;
  packId: string;
  examId: string;
  levelId: string;
  profileId?: string;
  profileSnapshot?: AgencyProfile;
  isCombined?: boolean;
  phaseSegments?: MockPhaseSegment[];
  activePhaseIndex?: number;
  sectionAssignments?: Record<string, string>; // questionId -> profile section ID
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

export interface CustomProfileRecord {
  id: string;
  packId: string;
  profile: AgencyProfile;
  createdAt: number;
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
  customProfiles!: EntityTable<CustomProfileRecord, 'id'>;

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

    this.version(3).stores({
      lessonProgress: 'id, packId, lessonId, completed',
      questionAttempts: '++id, packId, questionId, subjectId, topicId, taxonomyTag, attemptedAt',
      bookmarks: 'id, packId, questionId, subjectId, createdAt',
      mistakeBank: 'id, packId, questionId, subjectId, topicId, resolved, lastWrongAt',
      srsCards: 'id, packId, kind, itemId, dueAt',
      mockExams: 'id, packId, examId, profileId, status, startedAt, completedAt',
      studyDays: 'dateKey, updatedAt',
      customProfiles: 'id, packId, updatedAt',
    });
  }
}

export const db = new KpExamPrepDB();
