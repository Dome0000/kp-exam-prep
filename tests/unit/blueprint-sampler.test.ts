import { describe, expect, it } from 'vitest';
import { loadExamPack } from '@/packs/registry';
import { sampleExamByBlueprint, selectQuestionsForPractice } from '@/engine/blueprintSampler';

describe('Blueprint-based deterministic sampler & practice filter', () => {
  it('produces identical question sequences for the same seed (shareable exam sets)', async () => {
    const pack = await loadExamPack('pak-kor');
    const officialExam = pack.blueprint.exams.find((e) => e.id === 'official-full')!;
    const miniExam = pack.blueprint.exams.find((e) => e.id === 'mini-mock')!;

    const runA = sampleExamByBlueprint(pack, officialExam, 48291);
    const runB = sampleExamByBlueprint(pack, officialExam, 48291);
    expect(runA).toEqual(runB);
    expect(runA).toHaveLength(100);
    expect(new Set(runA).size).toBe(100);

    const miniA = sampleExamByBlueprint(pack, miniExam, 12345);
    const miniB = sampleExamByBlueprint(pack, miniExam, 12345);
    expect(miniA).toEqual(miniB);
    expect(miniA).toHaveLength(20);
  });

  it('keeps passage-group items contiguous and ordered in sampled exams', async () => {
    const pack = await loadExamPack('pak-kor');
    const officialExam = pack.blueprint.exams.find((e) => e.id === 'official-full')!;
    const ids = sampleExamByBlueprint(pack, officialExam, 777);

    const tableItems = ids
      .map((id, idx) => ({ q: pack.questionsById[id]!, idx }))
      .filter((item) => item.q.passageGroupId === 'pg-table-budget');

    expect(tableItems).toHaveLength(5);
    for (let i = 1; i < tableItems.length; i += 1) {
      expect(tableItems[i]!.idx).toBe(tableItems[i - 1]!.idx + 1);
      expect(tableItems[i]!.q.passageOrder).toBeGreaterThan(
        tableItems[i - 1]!.q.passageOrder ?? 0,
      );
    }
  });

  it('filters practice questions by difficulty, limit, and verifiedOnly', async () => {
    const pack = await loadExamPack('pak-kor');
    const easyLimited = selectQuestionsForPractice(pack, {
      subject: 'analytical',
      difficulty: 1,
      limit: 5,
    });
    expect(easyLimited).toHaveLength(5);
    expect(easyLimited.every((q) => q.difficulty === 1)).toBe(true);

    const verifiedCivics = selectQuestionsForPractice(pack, {
      subject: 'civics',
      verifiedOnly: true,
    });
    expect(verifiedCivics).toHaveLength(0);
  });
});
