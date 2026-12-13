import { describe, expect, it } from 'vitest';
import { sampleCombinedExam, sampleExamByProfile } from '@/engine/profileSampler';
import { scoreCombinedMockExam, scoreProfileMockExam } from '@/engine/scoring';
import { resolvePackWithProfile } from '@/packs/profileResolver';
import { getBuiltInProfile, listBuiltInProfiles, loadExamPack } from '@/packs/registry';

describe('Agency Profile sampler, scoring & Combined ภาค ก. + ภาค ข. mode', () => {
  it('deterministically samples zero-overlap exams matching exact quotas for all 5 built-in profiles', async () => {
    const profiles = listBuiltInProfiles('phase-b-computer-core');
    expect(profiles.length).toBeGreaterThanOrEqual(5);

    for (const profile of profiles) {
      const resolved = await resolvePackWithProfile('phase-b-computer-core', profile);
      const expectedTotal = profile.sections.reduce((s, sec) => s + sec.items, 0);

      const run1 = sampleExamByProfile(resolved, profile, 2569);
      const run2 = sampleExamByProfile(resolved, profile, 2569);

      expect(run1.shortfalls).toHaveLength(0);
      expect(run1.questionIds).toHaveLength(expectedTotal);
      expect(new Set(run1.questionIds).size).toBe(expectedTotal);
      expect(run1.questionIds).toEqual(run2.questionIds);
    }
  });

  it('scores a profile mock accurately against overallPassPercent', async () => {
    const rdProfile = getBuiltInProfile('rd-2568');
    expect(rdProfile).toBeDefined();
    const resolved = await resolvePackWithProfile('phase-b-computer-core', rdProfile!);
    const sampled = sampleExamByProfile(resolved, rdProfile!, 42);

    // Answer all correctly -> 100% pass (200 / 200)
    const perfectAnswers: Record<string, number> = {};
    for (const qId of sampled.questionIds) {
      perfectAnswers[qId] = resolved.questionsById[qId]!.answer;
    }
    const perfectReport = scoreProfileMockExam(
      resolved,
      rdProfile!,
      sampled.questionIds,
      perfectAnswers,
      sampled.sectionAssignments,
      1200,
    );
    expect(perfectReport.totalScore).toBe(200);
    expect(perfectReport.maxScore).toBe(200);
    expect(perfectReport.passed).toBe(true);

    // Answer all wrong -> 0% fail
    const zeroAnswers: Record<string, number> = {};
    for (const qId of sampled.questionIds) {
      zeroAnswers[qId] = (resolved.questionsById[qId]!.answer + 1) % 4;
    }
    const failReport = scoreProfileMockExam(
      resolved,
      rdProfile!,
      sampled.questionIds,
      zeroAnswers,
      sampled.sectionAssignments,
      600,
    );
    expect(failReport.totalScore).toBe(0);
    expect(failReport.passed).toBe(false);
  });

  it('enforces independent pass verdicts in Combined ภาค ก. + ภาค ข. mode (local-dla)', async () => {
    const dlaProfile = getBuiltInProfile('local-dla');
    expect(dlaProfile?.includesPhaseA).toBe(true);

    const phaseAPack = await loadExamPack('pak-kor');
    const phaseBPack = await resolvePackWithProfile('phase-b-computer-core', dlaProfile!);
    const miniPhaseA = phaseAPack.blueprint.exams.find((e) => e.category === 'mini')!;
    const levelA = phaseAPack.blueprint.levels[0]!;

    const combined = sampleCombinedExam({
      phaseAPack,
      phaseAExam: miniPhaseA,
      phaseBPack,
      profile: dlaProfile!,
      seed: 999,
    });

    expect(combined.phaseSegments).toHaveLength(2);
    expect(combined.phaseSegments[0]?.phase).toBe('phase-a');
    expect(combined.phaseSegments[1]?.phase).toBe('phase-b');

    // Case 1: Pass Part A (100%) but Fail Part B (0%) -> Overall MUST FAIL
    const passAOnly: Record<string, number> = {};
    for (const qId of combined.phaseSegments[0]!.questionIds) {
      passAOnly[qId] = phaseAPack.questionsById[qId]!.answer;
    }
    const reportAOnly = scoreCombinedMockExam({
      phaseAPack,
      phaseAExam: miniPhaseA,
      phaseALevel: levelA,
      phaseBPack,
      profile: dlaProfile!,
      phaseSegments: combined.phaseSegments,
      answers: passAOnly,
      sectionAssignments: combined.sectionAssignments,
    });
    expect(reportAOnly.phaseBreakdown?.phaseA.passed).toBe(true);
    expect(reportAOnly.phaseBreakdown?.phaseB.passed).toBe(false);
    expect(reportAOnly.passed).toBe(false);

    // Case 2: Pass BOTH Part A & Part B -> Overall PASSES
    const passBoth = { ...passAOnly };
    for (const qId of combined.phaseSegments[1]!.questionIds) {
      passBoth[qId] = phaseBPack.questionsById[qId]!.answer;
    }
    const reportBoth = scoreCombinedMockExam({
      phaseAPack,
      phaseAExam: miniPhaseA,
      phaseALevel: levelA,
      phaseBPack,
      profile: dlaProfile!,
      phaseSegments: combined.phaseSegments,
      answers: passBoth,
      sectionAssignments: combined.sectionAssignments,
    });
    expect(reportBoth.phaseBreakdown?.phaseA.passed).toBe(true);
    expect(reportBoth.phaseBreakdown?.phaseB.passed).toBe(true);
    expect(reportBoth.passed).toBe(true);
  });

  it('generates at least 5 sequential non-overlapping mock exams for all 5 built-in profiles', async () => {
    const profiles = listBuiltInProfiles('phase-b-computer-core');
    const expectedIds = ['central-general', 'local-dla', 'rd-2568', 'mdes-2569', 'bma-2568'];
    const profileIds = profiles.map((p) => p.id);

    for (const expectedId of expectedIds) {
      expect(profileIds).toContain(expectedId);
    }

    for (const profile of profiles.filter((p) => expectedIds.includes(p.id))) {
      const resolved = await resolvePackWithProfile('phase-b-computer-core', profile);
      const expectedTotal = profile.sections.reduce((sum, sec) => sum + sec.items, 0);
      expect(expectedTotal).toBe(50);

      const seen = new Set<string>();
      const allDrawn: string[] = [];

      for (let round = 1; round <= 5; round += 1) {
        const remainingPack = {
          ...resolved,
          questions: resolved.questions.filter((q) => !seen.has(q.id)),
        };
        const sampled = sampleExamByProfile(remainingPack, profile, 1000 + round);

        expect(sampled.shortfalls).toHaveLength(0);
        expect(sampled.questionIds).toHaveLength(expectedTotal);

        for (const qId of sampled.questionIds) {
          seen.add(qId);
          allDrawn.push(qId);
        }
      }

      expect(allDrawn).toHaveLength(250);
      expect(new Set(allDrawn).size).toBe(250);
    }
  });
});
