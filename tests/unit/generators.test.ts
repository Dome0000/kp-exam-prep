import { describe, expect, it } from 'vitest';
import { generateProceduralQuestions } from '@/engine/generators';
import { QuestionSchema } from '@/packs/schema';

describe('Seeded deterministic procedural question generators (อนุกรม & ร้อยละ)', () => {
  it('generates deterministic, schema-valid number-series questions across all difficulties', () => {
    const batchA = generateProceduralQuestions({ kind: 'number-series', seed: 999, count: 30 });
    const batchB = generateProceduralQuestions({ kind: 'number-series', seed: 999, count: 30 });

    expect(batchA).toEqual(batchB);
    expect(batchA).toHaveLength(30);

    for (const q of batchA) {
      expect(QuestionSchema.safeParse(q).success).toBe(true);
      expect(new Set(q.choices).size).toBe(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(4);
      expect(q.explanation).toContain(q.choices[q.answer]!.replace(/,/g, ''));
    }
  });

  it('generates deterministic, schema-valid percentage questions across all difficulties', () => {
    const batchA = generateProceduralQuestions({ kind: 'percentage', seed: 2569, count: 30 });
    const batchB = generateProceduralQuestions({ kind: 'percentage', seed: 2569, count: 30 });

    expect(batchA).toEqual(batchB);
    expect(batchA).toHaveLength(30);

    for (const q of batchA) {
      expect(QuestionSchema.safeParse(q).success).toBe(true);
      expect(new Set(q.choices).size).toBe(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(4);
    }
  });
});
