import type {
  AddonManifest,
  AgencyProfile,
  LoadedAddon,
  LoadedExamPack,
  ProfileSection,
  Question,
  WrittenQuestion,
} from './schema';
import { matchesTagPattern, sortSectionsBySpecificity } from './taxonomy';

export interface SectionFeasibilityItem {
  sectionIndex: number;
  labelTh: string;
  tagPattern: string;
  required: number;
  availableTotal: number;
  allocatedWithoutOverlap: number;
  shortfall: number;
}

export interface ProfileFeasibilityReport {
  feasible: boolean;
  totalRequired: number;
  totalAllocated: number;
  sections: SectionFeasibilityItem[];
}

/**
 * Pure feasibility checker usable in both browser runtime and Node CLI (`validate:content`).
 */
export function checkProfileBankFeasibility(
  questions: Question[],
  profile: AgencyProfile,
): ProfileFeasibilityReport {
  const ordered = sortSectionsBySpecificity(profile.sections);
  const usedIds = new Set<string>();
  const resultsByIdx = new Map<number, SectionFeasibilityItem>();

  for (const { section, originalIndex } of ordered) {
    const matchingAll = questions.filter((q) => matchesTagPattern(q.taxonomyTag, section.tagPattern));
    const availableUnused = matchingAll.filter((q) => !usedIds.has(q.id));
    const takeCount = Math.min(section.items, availableUnused.length);
    for (let i = 0; i < takeCount; i += 1) {
      usedIds.add(availableUnused[i]!.id);
    }
    resultsByIdx.set(originalIndex, {
      sectionIndex: originalIndex,
      labelTh: section.labelTh,
      tagPattern: section.tagPattern,
      required: section.items,
      availableTotal: matchingAll.length,
      allocatedWithoutOverlap: takeCount,
      shortfall: Math.max(0, section.items - takeCount),
    });
  }

  const sections = profile.sections.map((_, i) => resultsByIdx.get(i)!);
  const totalRequired = sections.reduce((sum, s) => sum + s.required, 0);
  const totalAllocated = sections.reduce((sum, s) => sum + s.allocatedWithoutOverlap, 0);

  return {
    feasible: sections.every((s) => s.shortfall === 0),
    totalRequired,
    totalAllocated,
    sections,
  };
}

export function mergePackWithAddons(
  corePack: LoadedExamPack,
  addons: LoadedAddon[],
  profile?: AgencyProfile,
): LoadedExamPack {
  if (addons.length === 0 && !profile) return corePack;

  const questionsById: Record<string, Question> = { ...corePack.questionsById };
  const questions: Question[] = [...corePack.questions];

  const writtenQuestionsById: Record<string, WrittenQuestion> = { ...corePack.writtenQuestionsById };
  const writtenQuestions: WrittenQuestion[] = [...corePack.writtenQuestions];

  const lessonIds = new Set(corePack.lessons.map((l) => l.id));
  const lessons = [...corePack.lessons];

  const flashcardIds = new Set(corePack.flashcards.map((f) => f.id));
  const flashcards = [...corePack.flashcards];

  const appliedAddons: AddonManifest[] = [];

  for (const addon of addons) {
    appliedAddons.push(addon.manifest);

    for (const q of addon.questions) {
      if (!questionsById[q.id]) {
        questionsById[q.id] = q;
        questions.push(q);
      }
    }
    for (const w of addon.writtenQuestions) {
      if (!writtenQuestionsById[w.id]) {
        writtenQuestionsById[w.id] = w;
        writtenQuestions.push(w);
      }
    }
    for (const l of addon.lessons) {
      if (!lessonIds.has(l.id)) {
        lessonIds.add(l.id);
        lessons.push(l);
      }
    }
    for (const fc of addon.flashcards) {
      if (!flashcardIds.has(fc.id)) {
        flashcardIds.add(fc.id);
        flashcards.push(fc);
      }
    }
  }

  lessons.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

  return {
    ...corePack,
    questions,
    questionsById,
    writtenQuestions,
    writtenQuestionsById,
    lessons,
    flashcards,
    appliedAddons,
    activeProfile: profile,
  };
}

export function getProfileMetrics(profile: AgencyProfile): {
  totalItems: number;
  totalScore: number;
  sectionWeights: Array<{
    section: ProfileSection;
    maxScore: number;
    weightPct: number;
  }>;
} {
  const totalItems = profile.sections.reduce((sum, s) => sum + s.items, 0);
  const totalScore = profile.sections.reduce((sum, s) => sum + s.items * s.scorePerItem, 0);
  const sectionWeights = profile.sections.map((section) => {
    const maxScore = section.items * section.scorePerItem;
    const weightPct = totalScore > 0 ? (maxScore / totalScore) * 100 : 0;
    return { section, maxScore, weightPct };
  });
  return { totalItems, totalScore, sectionWeights };
}

export function scaleProfileForMiniMock(profile: AgencyProfile, targetItems = 20): AgencyProfile {
  const { totalItems } = getProfileMetrics(profile);
  if (totalItems <= targetItems) return profile;

  const raw = profile.sections.map((s) => ({
    section: s,
    exact: (s.items / totalItems) * targetItems,
    allocated: Math.max(1, Math.floor((s.items / totalItems) * targetItems)),
  }));

  let currentSum = raw.reduce((sum, r) => sum + r.allocated, 0);
  if (currentSum > targetItems) {
    const sorted = [...raw].sort((a, b) => b.allocated - a.allocated);
    for (const item of sorted) {
      while (currentSum > targetItems && item.allocated > 1) {
        item.allocated -= 1;
        currentSum -= 1;
      }
    }
  } else if (currentSum < targetItems) {
    const sorted = [...raw].sort((a, b) => b.exact - b.allocated - (a.exact - a.allocated));
    let i = 0;
    while (currentSum < targetItems && sorted.length > 0) {
      sorted[i % sorted.length]!.allocated += 1;
      currentSum += 1;
      i += 1;
    }
  }

  return {
    ...profile,
    id: `${profile.id}-mini`,
    nameTh: `มินิเทสต์ — ${profile.shortNameTh}`,
    shortNameTh: `มินิเทสต์ ${profile.shortNameTh}`,
    timeLimitMin: Math.max(20, Math.round((profile.timeLimitMin * targetItems) / totalItems)),
    sections: raw.map((r) => ({
      ...r.section,
      items: r.allocated,
    })),
    includesPhaseA: false,
  };
}
