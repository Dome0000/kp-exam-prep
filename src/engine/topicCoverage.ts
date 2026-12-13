import type { TagAccuracyStat } from '@/db/repository';
import type { AgencyProfile, Question } from '@/packs/schema';
import { matchesTagPattern } from '@/packs/taxonomy';

export interface ProfileSectionCoverage {
  sectionId: string;
  labelTh: string;
  tagPattern: string;
  items: number;
  scorePerItem: number;
  sectionMaxScore: number;
  weightPct: number;
  bankCount: number;
  attempts: number;
  correct: number;
  masteryPct: number | null;
  priorityGap: number;
  isHighWeightWeak: boolean;
}

export interface ProfileCoverageSummary {
  profileId: string;
  totalItems: number;
  totalMaxScore: number;
  overallWeightedReadinessPct: number;
  sections: ProfileSectionCoverage[];
  highWeightWeakSections: ProfileSectionCoverage[];
}

export function computeProfileTopicCoverage(
  profile: AgencyProfile,
  questions: Question[],
  tagStats: TagAccuracyStat[],
): ProfileCoverageSummary {
  const totalItems = profile.sections.reduce((sum, s) => sum + s.items, 0);
  const totalMaxScore = profile.sections.reduce((sum, s) => sum + s.items * s.scorePerItem, 0);

  const sections: ProfileSectionCoverage[] = profile.sections.map((sec, idx) => {
    const sectionId = sec.id ?? `sec-${idx + 1}`;
    const sectionMaxScore = sec.items * sec.scorePerItem;
    const weightPct = totalMaxScore > 0 ? (sectionMaxScore / totalMaxScore) * 100 : 0;

    const bankCount = questions.filter(
      (q) => q.taxonomyTag && matchesTagPattern(q.taxonomyTag, sec.tagPattern),
    ).length;

    let attempts = 0;
    let correct = 0;
    for (const st of tagStats) {
      if (matchesTagPattern(st.taxonomyTag, sec.tagPattern)) {
        attempts += st.attempts;
        correct += st.correct;
      }
    }

    const masteryPct = attempts > 0 ? (correct / attempts) * 100 : null;
    const effectiveMastery = masteryPct ?? 0;
    const priorityGap = (weightPct * (100 - effectiveMastery)) / 100;
    const isHighWeightWeak = weightPct >= 10 && (masteryPct === null || masteryPct < 60);

    return {
      sectionId,
      labelTh: sec.labelTh,
      tagPattern: sec.tagPattern,
      items: sec.items,
      scorePerItem: sec.scorePerItem,
      sectionMaxScore,
      weightPct,
      bankCount,
      attempts,
      correct,
      masteryPct,
      priorityGap,
      isHighWeightWeak,
    };
  });

  const overallWeightedReadinessPct =
    totalMaxScore > 0
      ? sections.reduce((sum, s) => sum + (s.weightPct * (s.masteryPct ?? 0)) / 100, 0)
      : 0;

  const highWeightWeakSections = [...sections]
    .filter((s) => s.isHighWeightWeak)
    .sort((a, b) => b.priorityGap - a.priorityGap);

  return {
    profileId: profile.id,
    totalItems,
    totalMaxScore,
    overallWeightedReadinessPct,
    sections,
    highWeightWeakSections,
  };
}
