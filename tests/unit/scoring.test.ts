import { describe, expect, it } from 'vitest';
import { loadExamPack } from '@/packs/registry';
import { sampleExamByBlueprint } from '@/engine/blueprintSampler';
import { scoreMockExam } from '@/engine/scoring';

describe('Blueprint-driven scoring engine', () => {
  it('passes bachelor level when all 3 subjects meet 60% / 50% / 60% and computes average time per item', async () => {
    const pack = await loadExamPack('pak-kor');
    const officialExam = pack.blueprint.exams.find((e) => e.id === 'official-full')!;
    const bachelor = pack.blueprint.levels.find((l) => l.id === 'bachelor')!;

    const ids = sampleExamByBlueprint(pack, officialExam, 1001);
    const answers: Record<string, number> = {};

    let ana = 0;
    let eng = 0;
    let civ = 0;
    for (const id of ids) {
      const q = pack.questionsById[id]!;
      const wrong = (q.answer + 1) % 4;
      if (q.subject === 'analytical') {
        answers[id] = ana < 30 ? q.answer : wrong; // 60%
        ana += 1;
      } else if (q.subject === 'english') {
        answers[id] = eng < 13 ? q.answer : wrong; // 52%
        eng += 1;
      } else {
        answers[id] = civ < 15 ? q.answer : wrong; // 60%
        civ += 1;
      }
    }

    const report = scoreMockExam(pack, officialExam, bachelor, ids, answers, 6000);
    expect(report.passed).toBe(true);
    expect(report.totalScore).toBe((30 + 13 + 15) * 2);
    expect(report.maxScore).toBe(200);
    expect(report.averageTimePerItemSeconds).toBe(60);
  });

  it('fails master level at 62% analytical (requires >= 65%) even with 100% English & Civics', async () => {
    const pack = await loadExamPack('pak-kor');
    const officialExam = pack.blueprint.exams.find((e) => e.id === 'official-full')!;
    const master = pack.blueprint.levels.find((l) => l.id === 'master')!;

    const ids = sampleExamByBlueprint(pack, officialExam, 2002);
    const answers: Record<string, number> = {};

    let ana = 0;
    for (const id of ids) {
      const q = pack.questionsById[id]!;
      if (q.subject === 'analytical') {
        answers[id] = ana < 31 ? q.answer : (q.answer + 1) % 4; // 62% < 65%
        ana += 1;
      } else {
        answers[id] = q.answer;
      }
    }

    const report = scoreMockExam(pack, officialExam, master, ids, answers, 5000);
    expect(report.passed).toBe(false);
    expect(report.subjectResults.find((s) => s.subjectId === 'analytical')?.passed).toBe(false);
  });

  it('fails overall if English is below 50% even when other subjects score 100%', async () => {
    const pack = await loadExamPack('pak-kor');
    const officialExam = pack.blueprint.exams.find((e) => e.id === 'official-full')!;
    const bachelor = pack.blueprint.levels.find((l) => l.id === 'bachelor')!;

    const ids = sampleExamByBlueprint(pack, officialExam, 3003);
    const answers: Record<string, number> = {};

    let eng = 0;
    for (const id of ids) {
      const q = pack.questionsById[id]!;
      if (q.subject === 'english') {
        answers[id] = eng < 12 ? q.answer : (q.answer + 1) % 4; // 48% < 50%
        eng += 1;
      } else {
        answers[id] = q.answer;
      }
    }

    const report = scoreMockExam(pack, officialExam, bachelor, ids, answers, 4000);
    expect(report.passed).toBe(false);
    expect(report.subjectResults.find((s) => s.subjectId === 'english')?.passed).toBe(false);
  });
});
