import { getLocalDateKey } from '@/lib/utils';
import { createInitialSrsState, scheduleNextSrs, type SrsGrade } from '@/engine/srs';
import type { AgencyProfile } from '@/packs/schema';
import {
  db,
  type BookmarkRecord,
  type CustomProfileRecord,
  type LessonProgressRecord,
  type MistakeRecord,
  type MockExamSessionRecord,
  type SrsCardRecord,
} from './database';

export function makeCompositeId(packId: string, itemId: string): string {
  return `${packId}::${itemId}`;
}

export function makeSrsId(packId: string, kind: 'question' | 'flashcard', itemId: string): string {
  return `${packId}::${kind}::${itemId}`;
}

async function touchStudyDay(delta: {
  questions?: number;
  lessons?: number;
  flashcards?: number;
}): Promise<void> {
  const dateKey = getLocalDateKey();
  const existing = await db.studyDays.get(dateKey);
  const now = Date.now();
  if (existing) {
    await db.studyDays.update(dateKey, {
      questionsAnswered: existing.questionsAnswered + (delta.questions ?? 0),
      lessonsCompleted: existing.lessonsCompleted + (delta.lessons ?? 0),
      flashcardsReviewed: (existing.flashcardsReviewed ?? 0) + (delta.flashcards ?? 0),
      updatedAt: now,
    });
  } else {
    await db.studyDays.put({
      dateKey,
      questionsAnswered: delta.questions ?? 0,
      lessonsCompleted: delta.lessons ?? 0,
      flashcardsReviewed: delta.flashcards ?? 0,
      updatedAt: now,
    });
  }
}

export async function markLessonRead(packId: string, lessonId: string): Promise<void> {
  const id = makeCompositeId(packId, lessonId);
  const existing = await db.lessonProgress.get(id);
  const now = Date.now();
  if (existing) {
    await db.lessonProgress.update(id, { lastReadAt: now });
  } else {
    await db.lessonProgress.put({
      id,
      packId,
      lessonId,
      completed: false,
      lastReadAt: now,
    });
  }
}

export async function setLessonCompleted(
  packId: string,
  lessonId: string,
  completed: boolean,
): Promise<void> {
  const id = makeCompositeId(packId, lessonId);
  const existing = await db.lessonProgress.get(id);
  const now = Date.now();
  await db.lessonProgress.put({
    id,
    packId,
    lessonId,
    completed,
    completedAt: completed ? now : undefined,
    lastReadAt: existing?.lastReadAt ?? now,
  });
  if (completed && !existing?.completed) {
    await touchStudyDay({ lessons: 1 });
  }
}

export async function getPackLessonProgress(packId: string): Promise<LessonProgressRecord[]> {
  return db.lessonProgress.where('packId').equals(packId).toArray();
}

export async function recordQuestionAttempt(params: {
  packId: string;
  questionId: string;
  subjectId: string;
  topicId: string;
  taxonomyTag?: string;
  selectedAnswer: number;
  isCorrect: boolean;
  timeSpentMs?: number;
  mode: 'practice' | 'mock' | 'placement' | 'srs' | 'generator' | 'written-self-check';
  selfScore?: number;
  maxSelfScore?: number;
}): Promise<void> {
  const now = Date.now();
  await db.transaction(
    'rw',
    [db.questionAttempts, db.mistakeBank, db.srsCards, db.studyDays],
    async () => {
      await db.questionAttempts.add({
        packId: params.packId,
        questionId: params.questionId,
        subjectId: params.subjectId,
        topicId: params.topicId,
        taxonomyTag: params.taxonomyTag,
        selectedAnswer: params.selectedAnswer,
        isCorrect: params.isCorrect,
        timeSpentMs: Math.max(0, Math.round(params.timeSpentMs ?? 0)),
        mode: params.mode,
        selfScore: params.selfScore,
        maxSelfScore: params.maxSelfScore,
        attemptedAt: now,
      });

      // Only persist authored objective pack questions into mistake bank & SRS
      if (!params.questionId.startsWith('gen-') && params.mode !== 'written-self-check') {
        const mistakeId = makeCompositeId(params.packId, params.questionId);
        const existingMistake = await db.mistakeBank.get(mistakeId);

        if (!params.isCorrect) {
          await db.mistakeBank.put({
            id: mistakeId,
            packId: params.packId,
            questionId: params.questionId,
            subjectId: params.subjectId,
            topicId: params.topicId,
            wrongCount: (existingMistake?.wrongCount ?? 0) + 1,
            lastWrongAt: now,
            resolved: false,
          });

          // Automatically enqueue wrong question into SM-2 SRS due immediately
          const srsId = makeSrsId(params.packId, 'question', params.questionId);
          const existingSrs = await db.srsCards.get(srsId);
          const initial = existingSrs ?? createInitialSrsState(now);
          const next = scheduleNextSrs(initial, 0, now);
          await db.srsCards.put({
            id: srsId,
            packId: params.packId,
            kind: 'question',
            itemId: params.questionId,
            subjectId: params.subjectId,
            topicId: params.topicId,
            ...next,
            dueAt: now,
          });
        } else if (existingMistake && !existingMistake.resolved) {
          await db.mistakeBank.update(mistakeId, { resolved: true });
        }
      }
    },
  );

  await touchStudyDay({ questions: 1 });
}

export async function reviewSrsCard(params: {
  packId: string;
  kind: 'question' | 'flashcard';
  itemId: string;
  subjectId: string;
  topicId: string;
  grade: SrsGrade;
  now?: number;
}): Promise<SrsCardRecord> {
  const now = params.now ?? Date.now();
  const id = makeSrsId(params.packId, params.kind, params.itemId);
  const existing = await db.srsCards.get(id);
  const base = existing ?? createInitialSrsState(now);
  const next = scheduleNextSrs(base, params.grade, now);

  const record: SrsCardRecord = {
    id,
    packId: params.packId,
    kind: params.kind,
    itemId: params.itemId,
    subjectId: params.subjectId,
    topicId: params.topicId,
    ...next,
  };

  await db.srsCards.put(record);
  if (params.kind === 'flashcard') {
    await touchStudyDay({ flashcards: 1 });
  }
  return record;
}

export async function getDueSrsCards(
  packId: string,
  kind?: 'question' | 'flashcard',
  now = Date.now(),
): Promise<SrsCardRecord[]> {
  const all = await db.srsCards.where('packId').equals(packId).toArray();
  return all
    .filter((c) => (!kind || c.kind === kind) && c.dueAt <= now)
    .sort((a, b) => a.dueAt - b.dueAt);
}

export async function getAllSrsCards(packId: string): Promise<SrsCardRecord[]> {
  return db.srsCards.where('packId').equals(packId).toArray();
}

export async function toggleBookmark(params: {
  packId: string;
  questionId: string;
  subjectId: string;
  topicId: string;
}): Promise<boolean> {
  const id = makeCompositeId(params.packId, params.questionId);
  const existing = await db.bookmarks.get(id);
  if (existing) {
    await db.bookmarks.delete(id);
    return false;
  }
  await db.bookmarks.put({
    id,
    packId: params.packId,
    questionId: params.questionId,
    subjectId: params.subjectId,
    topicId: params.topicId,
    createdAt: Date.now(),
  });
  return true;
}

export async function getPackBookmarks(packId: string): Promise<BookmarkRecord[]> {
  const list = await db.bookmarks.where('packId').equals(packId).toArray();
  return list.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getActiveMistakes(packId: string): Promise<MistakeRecord[]> {
  const list = await db.mistakeBank.where('packId').equals(packId).toArray();
  return list.filter((m) => !m.resolved).sort((a, b) => b.lastWrongAt - a.lastWrongAt);
}

export async function saveMockExamSession(session: MockExamSessionRecord): Promise<void> {
  await db.mockExams.put(session);
}

export async function getInProgressMockExam(
  packId: string,
): Promise<MockExamSessionRecord | undefined> {
  const sessions = await db.mockExams.where('packId').equals(packId).toArray();
  return sessions
    .filter((s) => s.status === 'in-progress')
    .sort((a, b) => b.updatedAt - a.updatedAt)[0];
}

export async function getMockExamById(id: string): Promise<MockExamSessionRecord | undefined> {
  return db.mockExams.get(id);
}

export async function listCompletedMockExams(packId: string): Promise<MockExamSessionRecord[]> {
  const sessions = await db.mockExams.where('packId').equals(packId).toArray();
  return sessions
    .filter((s) => s.status === 'completed')
    .sort((a, b) => (b.completedAt ?? b.updatedAt) - (a.completedAt ?? a.updatedAt));
}

export async function deleteMockExam(id: string): Promise<void> {
  await db.mockExams.delete(id);
}

// --- Custom Agency Profiles (IndexedDB) ---

export async function saveCustomProfile(profile: AgencyProfile): Promise<CustomProfileRecord> {
  const existing = await db.customProfiles.get(profile.id);
  const now = Date.now();
  const record: CustomProfileRecord = {
    id: profile.id,
    packId: profile.packId,
    profile: { ...profile, isCustom: true },
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await db.customProfiles.put(record);
  return record;
}

export async function listCustomProfiles(packId?: string): Promise<AgencyProfile[]> {
  const rows = packId
    ? await db.customProfiles.where('packId').equals(packId).toArray()
    : await db.customProfiles.toArray();
  return rows
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map((r) => ({ ...r.profile, isCustom: true }));
}

export async function getCustomProfile(profileId: string): Promise<AgencyProfile | undefined> {
  const row = await db.customProfiles.get(profileId);
  return row ? { ...row.profile, isCustom: true } : undefined;
}

export async function deleteCustomProfile(profileId: string): Promise<void> {
  await db.customProfiles.delete(profileId);
}

// --- Study Streak & Accuracy Stats ---

export interface StudyStreakStats {
  currentStreak: number;
  totalStudyDays: number;
  studiedToday: boolean;
  todayQuestionsAnswered: number;
}

export async function getStudyStreak(referenceDate: Date = new Date()): Promise<StudyStreakStats> {
  const days = await db.studyDays.toArray();
  const byKey = new Map(days.map((d) => [d.dateKey, d]));
  const todayKey = getLocalDateKey(referenceDate);
  const todayRecord = byKey.get(todayKey);
  const studiedToday = Boolean(todayRecord);

  let currentStreak = 0;
  const cursor = new Date(referenceDate);
  if (!studiedToday) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (byKey.has(getLocalDateKey(cursor))) {
    currentStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return {
    currentStreak,
    totalStudyDays: byKey.size,
    studiedToday,
    todayQuestionsAnswered: todayRecord?.questionsAnswered ?? 0,
  };
}

export interface TopicAccuracyStat {
  topicId: string;
  subjectId: string;
  attempts: number;
  correct: number;
  accuracy: number;
  averageTimeMs: number;
}

export async function getPackTopicStats(packId: string): Promise<TopicAccuracyStat[]> {
  const attempts = await db.questionAttempts.where('packId').equals(packId).toArray();
  const acc = new Map<
    string,
    { subjectId: string; attempts: number; correct: number; totalTimeMs: number }
  >();

  for (const a of attempts) {
    const item = acc.get(a.topicId) ?? {
      subjectId: a.subjectId,
      attempts: 0,
      correct: 0,
      totalTimeMs: 0,
    };
    item.attempts += 1;
    if (a.isCorrect) item.correct += 1;
    item.totalTimeMs += a.timeSpentMs ?? 0;
    acc.set(a.topicId, item);
  }

  return Array.from(acc.entries()).map(([topicId, stat]) => ({
    topicId,
    subjectId: stat.subjectId,
    attempts: stat.attempts,
    correct: stat.correct,
    accuracy: stat.attempts > 0 ? (stat.correct / stat.attempts) * 100 : 0,
    averageTimeMs: stat.attempts > 0 ? Math.round(stat.totalTimeMs / stat.attempts) : 0,
  }));
}

export interface TagAccuracyStat {
  taxonomyTag: string;
  attempts: number;
  correct: number;
  accuracy: number;
}

export async function getPackTagStats(packId: string): Promise<TagAccuracyStat[]> {
  const attempts = await db.questionAttempts.where('packId').equals(packId).toArray();
  const acc = new Map<string, { attempts: number; correct: number }>();

  for (const a of attempts) {
    const tag = a.taxonomyTag ?? a.topicId;
    if (!tag) continue;
    const item = acc.get(tag) ?? { attempts: 0, correct: 0 };
    item.attempts += 1;
    if (a.isCorrect) item.correct += 1;
    acc.set(tag, item);
  }

  return Array.from(acc.entries()).map(([taxonomyTag, stat]) => ({
    taxonomyTag,
    attempts: stat.attempts,
    correct: stat.correct,
    accuracy: stat.attempts > 0 ? (stat.correct / stat.attempts) * 100 : 0,
  }));
}

export async function clearAllUserData(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.lessonProgress,
      db.questionAttempts,
      db.bookmarks,
      db.mistakeBank,
      db.srsCards,
      db.mockExams,
      db.studyDays,
      db.customProfiles,
    ],
    async () => {
      await db.lessonProgress.clear();
      await db.questionAttempts.clear();
      await db.bookmarks.clear();
      await db.mistakeBank.clear();
      await db.srsCards.clear();
      await db.mockExams.clear();
      await db.studyDays.clear();
      await db.customProfiles.clear();
    },
  );
}
