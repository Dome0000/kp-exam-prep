import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearAllUserData,
  getActiveMistakes,
  getDueSrsCards,
  getPackBookmarks,
  getPackLessonProgress,
  getStudyStreak,
  recordQuestionAttempt,
  reviewSrsCard,
  setLessonCompleted,
  toggleBookmark,
} from '@/db/repository';
import { exportProgressBackup, importProgressBackup } from '@/db/backup';

describe('Dexie v2 repository, SM-2 queue, and JSON backup/restore', () => {
  beforeEach(async () => {
    await clearAllUserData();
  });

  it('tracks lessons, mistakes, automatic SRS enqueue, flashcard reviews, bookmarks, and streaks', async () => {
    await setLessonCompleted('pak-kor', 'lesson-number-series', true);
    expect(await getPackLessonProgress('pak-kor')).toHaveLength(1);

    // Wrong answer adds to mistake bank AND SM-2 SRS queue
    await recordQuestionAttempt({
      packId: 'pak-kor',
      questionId: 'q-ana-01',
      subjectId: 'analytical',
      topicId: 'number-series',
      selectedAnswer: 0,
      isCorrect: false,
      timeSpentMs: 12000,
      mode: 'practice',
    });

    expect(await getActiveMistakes('pak-kor')).toHaveLength(1);
    expect(await getDueSrsCards('pak-kor', 'question')).toHaveLength(1);

    // Grading SM-2 schedules it in the future (no longer due immediately)
    await reviewSrsCard({
      packId: 'pak-kor',
      kind: 'question',
      itemId: 'q-ana-01',
      subjectId: 'analytical',
      topicId: 'number-series',
      grade: 2,
    });
    expect(await getDueSrsCards('pak-kor', 'question')).toHaveLength(0);

    // Correct attempt resolves mistake
    await recordQuestionAttempt({
      packId: 'pak-kor',
      questionId: 'q-ana-01',
      subjectId: 'analytical',
      topicId: 'number-series',
      selectedAnswer: 1,
      isCorrect: true,
      timeSpentMs: 8000,
      mode: 'practice',
    });
    expect(await getActiveMistakes('pak-kor')).toHaveLength(0);

    // Law flashcard review
    const fcCard = await reviewSrsCard({
      packId: 'pak-kor',
      kind: 'flashcard',
      itemId: 'fc-law-01',
      subjectId: 'civics',
      topicId: 'admin-org',
      grade: 3,
    });
    expect(fcCard.intervalDays).toBe(3);

    // Bookmark
    expect(
      await toggleBookmark({
        packId: 'pak-kor',
        questionId: 'q-eng-01',
        subjectId: 'english',
        topicId: 'conversation',
      }),
    ).toBe(true);
    expect(await getPackBookmarks('pak-kor')).toHaveLength(1);

    const streak = await getStudyStreak();
    expect(streak.currentStreak).toBeGreaterThanOrEqual(1);
    expect(streak.todayQuestionsAnswered).toBe(2);
  });

  it('exports and imports JSON v2 backup cleanly and rejects malformed files', async () => {
    await setLessonCompleted('pak-kor', 'lesson-admin-org', true);
    await recordQuestionAttempt({
      packId: 'pak-kor',
      questionId: 'q-civ-01',
      subjectId: 'civics',
      topicId: 'admin-org',
      selectedAnswer: 0,
      isCorrect: false,
      mode: 'practice',
    });

    const exported = await exportProgressBackup();
    await clearAllUserData();
    expect(await getPackLessonProgress('pak-kor')).toHaveLength(0);

    const summary = await importProgressBackup(exported);
    expect(summary.lessons).toBe(1);
    expect(summary.attempts).toBe(1);
    expect(summary.srsCards).toBe(1);

    await expect(importProgressBackup('bad-json')).rejects.toThrow();
    await expect(importProgressBackup('{"version":999}')).rejects.toThrow();
  });
});
