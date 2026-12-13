import type {
  BlueprintExamSpec,
  DifficultyLevel,
  LoadedExamPack,
  Question,
} from '@/packs/schema';
import { matchesTagPattern } from '@/packs/taxonomy';
import { createRng } from './generators/rng';

interface QuestionUnit {
  passageGroupId: string | null;
  topic: string;
  questions: Question[];
}

export function groupQuestionUnits(questions: Question[]): QuestionUnit[] {
  const byGroup = new Map<string, Question[]>();
  const units: QuestionUnit[] = [];

  for (const q of questions) {
    if (q.passageGroupId) {
      const list = byGroup.get(q.passageGroupId) ?? [];
      list.push(q);
      byGroup.set(q.passageGroupId, list);
    } else {
      units.push({
        passageGroupId: null,
        topic: q.topic,
        questions: [q],
      });
    }
  }

  for (const [passageGroupId, list] of byGroup.entries()) {
    const ordered = [...list].sort(
      (a, b) => (a.passageOrder ?? 0) - (b.passageOrder ?? 0) || a.id.localeCompare(b.id),
    );
    units.push({
      passageGroupId,
      topic: ordered[0]?.topic ?? '',
      questions: ordered,
    });
  }

  return units;
}

function pickUnitsExact(
  candidates: Question[],
  quota: number,
  seedKey: string,
): Question[] {
  const rng = createRng(seedKey);
  const units = rng.shuffle(groupQuestionUnits(candidates));

  if (candidates.length <= quota) {
    return units.flatMap((u) => u.questions);
  }

  const picked: Question[] = [];
  const leftovers: QuestionUnit[] = [];
  const seenTopics = new Set<string>();

  // Prioritize topic variety while preserving passage groups intact
  const prioritized = [...units].sort((a, b) => {
    const aSeen = seenTopics.has(a.topic) ? 1 : 0;
    const bSeen = seenTopics.has(b.topic) ? 1 : 0;
    return aSeen - bSeen;
  });

  for (const unit of prioritized) {
    if (picked.length + unit.questions.length <= quota) {
      picked.push(...unit.questions);
      seenTopics.add(unit.topic);
    } else {
      leftovers.push(unit);
    }
    if (picked.length === quota) break;
  }

  if (picked.length < quota) {
    for (const unit of leftovers) {
      for (const q of unit.questions) {
        if (picked.length >= quota) break;
        picked.push(q);
      }
      if (picked.length >= quota) break;
    }
  }

  return picked;
}

/**
 * Deterministic blueprint-based exam sampler.
 * Passing the same (pack, exam, seed) always produces the exact same ordered exam set,
 * enabling shareable exam URLs (`?pack=...&exam=...&seed=...`).
 */
export function sampleExamByBlueprint(
  pack: LoadedExamPack,
  exam: BlueprintExamSpec,
  seed: number,
): string[] {
  const selectedIds: string[] = [];

  for (const subjSpec of exam.subjects) {
    const subjectPool = pack.questions.filter((q) => q.subject === subjSpec.subjectId);

    if (subjSpec.topicDistribution && subjSpec.topicDistribution.length > 0) {
      for (const td of subjSpec.topicDistribution) {
        const topicPool = subjectPool.filter((q) => q.topic === td.topicId);
        const picked = pickUnitsExact(
          topicPool,
          td.items,
          `${seed}-${exam.id}-${subjSpec.subjectId}-${td.topicId}`,
        );
        for (const q of picked) selectedIds.push(q.id);
      }
    } else {
      const picked = pickUnitsExact(
        subjectPool,
        subjSpec.totalItems,
        `${seed}-${exam.id}-${subjSpec.subjectId}`,
      );
      for (const q of picked) selectedIds.push(q.id);
    }
  }

  return selectedIds;
}

export interface PracticeFilterOptions {
  subject?: string;
  topic?: string;
  tagPattern?: string;
  difficulty?: DifficultyLevel;
  verifiedOnly?: boolean;
  questionIds?: string[];
  limit?: number;
  seed?: number;
}

export function selectQuestionsForPractice(
  pack: LoadedExamPack,
  options: PracticeFilterOptions,
): Question[] {
  const idSet = options.questionIds ? new Set(options.questionIds) : null;

  const filtered = pack.questions.filter((q) => {
    if (options.subject && q.subject !== options.subject) return false;
    if (options.topic && q.topic !== options.topic) return false;
    if (options.tagPattern) {
      if (!q.taxonomyTag || !matchesTagPattern(q.taxonomyTag, options.tagPattern)) return false;
    }
    if (options.difficulty && q.difficulty !== options.difficulty) return false;
    if (options.verifiedOnly && q.reviewStatus !== 'verified') return false;
    if (idSet && !idSet.has(q.id)) return false;
    return true;
  });

  const units = groupQuestionUnits(filtered);
  const orderedUnits =
    options.seed !== undefined ? createRng(options.seed).shuffle(units) : units;
  const flat = orderedUnits.flatMap((u) => u.questions);

  if (options.limit && options.limit > 0 && flat.length > options.limit) {
    return flat.slice(0, options.limit);
  }
  return flat;
}
