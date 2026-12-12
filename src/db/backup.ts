import { z } from 'zod';
import { db } from './database';

const BackupSchema = z.object({
  version: z.literal(2),
  app: z.literal('kp-exam-prep'),
  exportedAt: z.string(),
  data: z.object({
    lessonProgress: z.array(
      z.object({
        id: z.string(),
        packId: z.string(),
        lessonId: z.string(),
        completed: z.boolean(),
        completedAt: z.number().optional(),
        lastReadAt: z.number(),
      }),
    ),
    questionAttempts: z.array(
      z.object({
        id: z.number().optional(),
        packId: z.string(),
        questionId: z.string(),
        subjectId: z.string(),
        topicId: z.string(),
        selectedAnswer: z.number().int().min(0).max(3),
        isCorrect: z.boolean(),
        timeSpentMs: z.number().default(0),
        mode: z.enum(['practice', 'mock', 'placement', 'srs', 'generator']),
        attemptedAt: z.number(),
      }),
    ),
    bookmarks: z.array(
      z.object({
        id: z.string(),
        packId: z.string(),
        questionId: z.string(),
        subjectId: z.string(),
        topicId: z.string(),
        createdAt: z.number(),
      }),
    ),
    mistakeBank: z.array(
      z.object({
        id: z.string(),
        packId: z.string(),
        questionId: z.string(),
        subjectId: z.string(),
        topicId: z.string(),
        wrongCount: z.number(),
        lastWrongAt: z.number(),
        resolved: z.boolean(),
      }),
    ),
    srsCards: z
      .array(
        z.object({
          id: z.string(),
          packId: z.string(),
          kind: z.enum(['question', 'flashcard']),
          itemId: z.string(),
          subjectId: z.string(),
          topicId: z.string(),
          easeFactor: z.number(),
          intervalDays: z.number(),
          repetitions: z.number(),
          dueAt: z.number(),
          lastReviewedAt: z.number(),
        }),
      )
      .default([]),
    mockExams: z.array(z.any()),
    studyDays: z.array(
      z.object({
        dateKey: z.string(),
        questionsAnswered: z.number(),
        lessonsCompleted: z.number(),
        flashcardsReviewed: z.number().default(0),
        updatedAt: z.number(),
      }),
    ),
  }),
});

export type BackupPayload = z.infer<typeof BackupSchema>;

export async function exportProgressBackup(): Promise<string> {
  const [lessonProgress, questionAttempts, bookmarks, mistakeBank, srsCards, mockExams, studyDays] =
    await Promise.all([
      db.lessonProgress.toArray(),
      db.questionAttempts.toArray(),
      db.bookmarks.toArray(),
      db.mistakeBank.toArray(),
      db.srsCards.toArray(),
      db.mockExams.toArray(),
      db.studyDays.toArray(),
    ]);

  const payload: BackupPayload = {
    version: 2,
    app: 'kp-exam-prep',
    exportedAt: new Date().toISOString(),
    data: {
      lessonProgress,
      questionAttempts,
      bookmarks,
      mistakeBank,
      srsCards,
      mockExams,
      studyDays,
    },
  };

  return JSON.stringify(payload, null, 2);
}

export async function importProgressBackup(rawJson: string): Promise<{
  lessons: number;
  attempts: number;
  srsCards: number;
  mockExams: number;
}> {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawJson);
  } catch {
    throw new Error('ไฟล์สำรองข้อมูลไม่ใช่รูปแบบ JSON ที่ถูกต้อง');
  }

  const parsed = BackupSchema.safeParse(parsedJson);
  if (!parsed.success) {
    throw new Error('โครงสร้างไฟล์สำรองข้อมูลไม่ถูกต้องหรือไม่รองรับ');
  }

  const { data } = parsed.data;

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
    ],
    async () => {
      await db.lessonProgress.clear();
      await db.questionAttempts.clear();
      await db.bookmarks.clear();
      await db.mistakeBank.clear();
      await db.srsCards.clear();
      await db.mockExams.clear();
      await db.studyDays.clear();

      if (data.lessonProgress.length > 0) await db.lessonProgress.bulkPut(data.lessonProgress);
      if (data.questionAttempts.length > 0)
        await db.questionAttempts.bulkAdd(
          data.questionAttempts.map(({ id: _id, ...rest }) => rest),
        );
      if (data.bookmarks.length > 0) await db.bookmarks.bulkPut(data.bookmarks);
      if (data.mistakeBank.length > 0) await db.mistakeBank.bulkPut(data.mistakeBank);
      if (data.srsCards.length > 0) await db.srsCards.bulkPut(data.srsCards);
      if (data.mockExams.length > 0) await db.mockExams.bulkPut(data.mockExams);
      if (data.studyDays.length > 0) await db.studyDays.bulkPut(data.studyDays);
    },
  );

  return {
    lessons: data.lessonProgress.length,
    attempts: data.questionAttempts.length,
    srsCards: data.srsCards.length,
    mockExams: data.mockExams.length,
  };
}
