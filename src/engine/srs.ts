/**
 * SM-2 Spaced Repetition Scheduler.
 *
 * Grade mapping for Thai UI:
 *   0 = ลืม (Again — reset interval to 1 day)
 *   1 = ยาก (Hard — short interval, lower ease)
 *   2 = พอจำได้ (Good — standard SM-2 progression)
 *   3 = แม่นมาก (Easy — boosted interval & ease)
 */
export type SrsGrade = 0 | 1 | 2 | 3;

export interface SrsState {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueAt: number;
  lastReviewedAt: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function createInitialSrsState(now = Date.now()): SrsState {
  return {
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    dueAt: now,
    lastReviewedAt: 0,
  };
}

export function scheduleNextSrs(
  prev: Pick<SrsState, 'easeFactor' | 'intervalDays' | 'repetitions'>,
  grade: SrsGrade,
  now = Date.now(),
): SrsState {
  // Map 0..3 UI grade to classic SM-2 quality 1, 3, 4, 5
  const qualityMap: Record<SrsGrade, number> = {
    0: 1,
    1: 3,
    2: 4,
    3: 5,
  };
  const q = qualityMap[grade];

  let easeFactor = prev.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (easeFactor < 1.3) easeFactor = 1.3;
  easeFactor = Math.round(easeFactor * 100) / 100;

  let repetitions = prev.repetitions;
  let intervalDays = prev.intervalDays;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    repetitions += 1;
    if (repetitions === 1) {
      intervalDays = grade === 3 ? 3 : 1;
    } else if (repetitions === 2) {
      intervalDays = grade === 3 ? 8 : 6;
    } else {
      const multiplier = grade === 1 ? 1.2 : grade === 3 ? easeFactor * 1.25 : easeFactor;
      intervalDays = Math.max(1, Math.round(intervalDays * multiplier));
    }
  }

  return {
    easeFactor,
    intervalDays,
    repetitions,
    dueAt: now + intervalDays * DAY_MS,
    lastReviewedAt: now,
  };
}
