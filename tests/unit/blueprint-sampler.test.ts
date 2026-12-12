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

  it('keeps passage-group items contiguous and ordered across any sampled passage group', async () => {
    const pack = await loadExamPack('pak-kor');
    const officialExam = pack.blueprint.exams.find((e) => e.id === 'official-full')!;
    const ids = sampleExamByBlueprint(pack, officialExam, 777);

    const groupedByPassage = new Map<string, { idx: number; order: number }[]>();
    ids.forEach((id, idx) => {
      const q = pack.questionsById[id]!;
      if (q.passageGroupId) {
        const list = groupedByPassage.get(q.passageGroupId) ?? [];
        list.push({ idx, order: q.passageOrder ?? 0 });
        groupedByPassage.set(q.passageGroupId, list);
      }
    });

    // Official-full exam includes data-table, symbol-logic, verbal-logic, thai-reading, conversation, reading-en groups
    expect(groupedByPassage.size).toBeGreaterThanOrEqual(5);

    for (const [, items] of groupedByPassage.entries()) {
      expect(items.length).toBeGreaterThanOrEqual(2);
      for (let i = 1; i < items.length; i += 1) {
        expect(items[i]!.idx).toBe(items[i - 1]!.idx + 1);
        expect(items[i]!.order).toBeGreaterThan(items[i - 1]!.order);
      }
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

    const expectedVerifiedCivics = pack.questions.filter(
      (q) => q.subject === 'civics' && q.reviewStatus === 'verified',
    ).length;
    const verifiedCivics = selectQuestionsForPractice(pack, {
      subject: 'civics',
      verifiedOnly: true,
    });
    expect(verifiedCivics).toHaveLength(expectedVerifiedCivics);
    expect(verifiedCivics.every((q) => q.reviewStatus === 'verified')).toBe(true);

    // Also verify verifiedOnly excludes items marked needs-review
    const syntheticPack = {
      ...pack,
      questions: pack.questions.map((q, i) =>
        q.subject === 'civics' && i % 2 === 0 ? { ...q, reviewStatus: 'needs-review' as const } : q,
      ),
    };
    const filteredSynthetic = selectQuestionsForPractice(syntheticPack, {
      subject: 'civics',
      verifiedOnly: true,
    });
    expect(filteredSynthetic.every((q) => q.reviewStatus === 'verified')).toBe(true);
    expect(filteredSynthetic.length).toBeLessThan(
      syntheticPack.questions.filter((q) => q.subject === 'civics').length,
    );
  });

  it('supports at least 5 non-overlapping official-full mock exam sets across every topic quota', async () => {
    const pack = await loadExamPack('pak-kor');
    const officialExam = pack.blueprint.exams.find((e) => e.id === 'official-full')!;
    expect(officialExam).toBeDefined();

    for (const subj of officialExam.subjects) {
      const subjectPool = pack.questions.filter((q) => q.subject === subj.subjectId);
      expect(subjectPool.length).toBeGreaterThanOrEqual(subj.totalItems * 5);

      expect(subj.topicDistribution?.length).toBeGreaterThan(0);
      for (const td of subj.topicDistribution ?? []) {
        const topicPool = subjectPool.filter((q) => q.topic === td.topicId);
        expect(topicPool.length).toBeGreaterThanOrEqual(td.items * 5);
      }
    }
  });
});
