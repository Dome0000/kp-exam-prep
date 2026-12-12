import { describe, expect, it } from 'vitest';
import { GENERATOR_PATTERNS, generateProceduralQuestions } from '@/engine/generators';
import { QuestionSchema } from '@/packs/schema';

describe('Seeded deterministic procedural question generators (อนุกรม & ร้อยละ)', () => {
  it('generates deterministic, schema-valid number-series questions across all difficulties and patterns', () => {
    const batchA = generateProceduralQuestions({ kind: 'number-series', seed: 999, count: 120 });
    const batchB = generateProceduralQuestions({ kind: 'number-series', seed: 999, count: 120 });

    expect(batchA).toEqual(batchB);
    expect(batchA).toHaveLength(120);

    const seenSubtopics = new Set<string>();
    for (const q of batchA) {
      expect(QuestionSchema.safeParse(q).success).toBe(true);
      expect(new Set(q.choices).size).toBe(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(4);
      expect(q.explanation).toContain(q.choices[q.answer]!.replace(/,/g, ''));
      seenSubtopics.add(q.subtopic);
    }

    // Verify all 12 ก.พ. series patterns are reachable
    for (const pattern of GENERATOR_PATTERNS['number-series']) {
      expect(seenSubtopics.has(pattern)).toBe(true);
    }
  });

  it('generates deterministic, schema-valid percentage questions across all difficulties and patterns', () => {
    const batchA = generateProceduralQuestions({ kind: 'percentage', seed: 2569, count: 120 });
    const batchB = generateProceduralQuestions({ kind: 'percentage', seed: 2569, count: 120 });

    expect(batchA).toEqual(batchB);
    expect(batchA).toHaveLength(120);

    const seenSubtopics = new Set<string>();
    for (const q of batchA) {
      expect(QuestionSchema.safeParse(q).success).toBe(true);
      expect(new Set(q.choices).size).toBe(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(4);
      const ansChoice = q.choices[q.answer]!;
      const numericPart = ansChoice.replace(/[^0-9]/g, '');
      expect(q.explanation.replace(/,/g, '')).toContain(numericPart);
      seenSubtopics.add(q.subtopic);
    }

    // Verify all 9 ก.พ. percentage patterns are reachable
    for (const pattern of GENERATOR_PATTERNS.percentage) {
      expect(seenSubtopics.has(pattern)).toBe(true);
    }
  });

  it('respects explicit difficulty filter and mixed mode across both generators', () => {
    for (const difficulty of [1, 2, 3] as const) {
      const mixed = generateProceduralQuestions({
        kind: 'mixed',
        seed: 2026,
        count: 20,
        difficulty,
      });
      expect(mixed).toHaveLength(20);
      for (const q of mixed) {
        expect(q.difficulty).toBe(difficulty);
        expect(QuestionSchema.safeParse(q).success).toBe(true);
      }
      const seriesCount = mixed.filter((q) => q.topic === 'number-series').length;
      const mathCount = mixed.filter((q) => q.topic === 'general-math').length;
      expect(seriesCount).toBe(10);
      expect(mathCount).toBe(10);
    }
  });
});
