import type { MockPhaseSegment } from '@/db/database';
import type { AgencyProfile, BlueprintExamSpec, LoadedExamPack } from '@/packs/schema';
import { matchesTagPattern, sortSectionsBySpecificity } from '@/packs/taxonomy';
import { sampleExamByBlueprint } from './blueprintSampler';
import { createRng } from './generators/rng';

export interface ProfileSampledExam {
  questionIds: string[];
  sectionAssignments: Record<string, string>;
  shortfalls: { sectionId: string; labelTh: string; required: number; sampled: number }[];
}

/**
 * Deterministically samples a mock exam according to an AgencyProfile's sections.
 * Allocates most-specific tagPatterns first to guarantee zero question overlap across sections,
 * then orders the resulting question list in the profile's display section order.
 */
export function sampleExamByProfile(
  pack: LoadedExamPack,
  profile: AgencyProfile,
  seed: number,
): ProfileSampledExam {
  const orderedForAllocation = sortSectionsBySpecificity(profile.sections);
  const usedIds = new Set<string>();
  const pickedByOrigIdx = new Map<number, string[]>();
  const sectionAssignments: Record<string, string> = {};
  const shortfalls: ProfileSampledExam['shortfalls'] = [];

  for (const entry of orderedForAllocation) {
    const sec = entry.section;
    const sectionId = sec.id ?? `sec-${entry.originalIndex + 1}`;
    const rng = createRng(`profile-${profile.id}-${seed}-${sectionId}-${sec.tagPattern}`);

    const candidates = pack.questions.filter(
      (q) => !usedIds.has(q.id) && q.taxonomyTag && matchesTagPattern(q.taxonomyTag, sec.tagPattern),
    );
    const shuffled = rng.shuffle(candidates);
    const picked = shuffled.slice(0, sec.items);

    const ids: string[] = [];
    for (const q of picked) {
      usedIds.add(q.id);
      ids.push(q.id);
      sectionAssignments[q.id] = sectionId;
    }

    pickedByOrigIdx.set(entry.originalIndex, ids);

    if (picked.length < sec.items) {
      shortfalls.push({
        sectionId,
        labelTh: sec.labelTh,
        required: sec.items,
        sampled: picked.length,
      });
    }
  }

  // Re-assemble in the profile's natural section order
  const questionIds: string[] = [];
  for (let i = 0; i < profile.sections.length; i += 1) {
    const ids = pickedByOrigIdx.get(i) ?? [];
    questionIds.push(...ids);
  }

  return { questionIds, sectionAssignments, shortfalls };
}

export interface CombinedSampledExam {
  questionIds: string[];
  sectionAssignments: Record<string, string>;
  phaseSegments: MockPhaseSegment[];
}

/**
 * Samples a two-phase combined mock exam (Part A: ภาค ก. + Part B: ภาค ข.)
 * for profiles where `includesPhaseA === true` (e.g. local-dla / กสถ.).
 */
export function sampleCombinedExam(params: {
  phaseAPack: LoadedExamPack;
  phaseAExam: BlueprintExamSpec;
  phaseBPack: LoadedExamPack;
  profile: AgencyProfile;
  seed: number;
}): CombinedSampledExam {
  const { phaseAPack, phaseAExam, phaseBPack, profile, seed } = params;

  const partAIds = sampleExamByBlueprint(phaseAPack, phaseAExam, seed);
  const partBSampled = sampleExamByProfile(phaseBPack, profile, seed);

  const phaseADuration = (profile.phaseATimeLimitMin ?? phaseAExam.timeLimitMinutes) * 60;
  const phaseBDuration = profile.timeLimitMin * 60;

  const phaseSegments: MockPhaseSegment[] = [
    {
      phase: 'phase-a',
      labelTh: `ภาค ก. (${phaseAExam.shortName})`,
      packId: phaseAPack.manifest.id,
      examId: phaseAExam.id,
      questionIds: partAIds,
      durationSeconds: phaseADuration,
      remainingSeconds: phaseADuration,
      completed: false,
    },
    {
      phase: 'phase-b',
      labelTh: `ภาค ข. (${profile.shortNameTh})`,
      packId: phaseBPack.manifest.id,
      profileId: profile.id,
      questionIds: partBSampled.questionIds,
      durationSeconds: phaseBDuration,
      remainingSeconds: phaseBDuration,
      completed: false,
    },
  ];

  return {
    questionIds: [...partAIds, ...partBSampled.questionIds],
    sectionAssignments: partBSampled.sectionAssignments,
    phaseSegments,
  };
}
