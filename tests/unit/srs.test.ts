import { describe, expect, it } from 'vitest';
import { createInitialSrsState, scheduleNextSrs } from '@/engine/srs';

describe('SM-2 spaced repetition scheduler', () => {
  it('progresses intervals on Good (2) and boosts on Easy (3)', () => {
    const now = 1_700_000_000_000;
    const s0 = createInitialSrsState(now);

    const s1 = scheduleNextSrs(s0, 2, now);
    expect(s1.repetitions).toBe(1);
    expect(s1.intervalDays).toBe(1);

    const s2 = scheduleNextSrs(s1, 2, now);
    expect(s2.repetitions).toBe(2);
    expect(s2.intervalDays).toBe(6);

    const s3 = scheduleNextSrs(s2, 2, now);
    expect(s3.repetitions).toBe(3);
    expect(s3.intervalDays).toBeGreaterThan(6);

    const easyFirst = scheduleNextSrs(s0, 3, now);
    expect(easyFirst.intervalDays).toBe(3);
    expect(easyFirst.easeFactor).toBeGreaterThan(2.5);
  });

  it('resets repetitions to 0 and interval to 1 day on Again (0) while keeping easeFactor >= 1.3', () => {
    const now = 1_700_000_000_000;
    let state = { easeFactor: 1.4, intervalDays: 12, repetitions: 4 };

    for (let i = 0; i < 5; i += 1) {
      state = scheduleNextSrs(state, 0, now);
      expect(state.repetitions).toBe(0);
      expect(state.intervalDays).toBe(1);
      expect(state.easeFactor).toBeGreaterThanOrEqual(1.3);
    }
  });
});
