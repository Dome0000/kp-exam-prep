import type { AddonExtraTag, ProfileSection, TaxonomyFile, TaxonomyTopic } from './schema';

/**
 * Matches a fine-grained question taxonomyTag (e.g. "network.ip-subnetting")
 * against a profile section tagPattern:
 * - Exact match: "network.ip-subnetting"
 * - Prefix wildcard: "network.*" (matches "network" and "network.<anything>")
 * - Multi-pattern pipe: "hardware.*|os.*"
 * - Global wildcard: "*"
 */
export function matchesSinglePattern(tag: string, singlePattern: string): boolean {
  const cleanTag = tag.trim();
  const cleanPat = singlePattern.trim();
  if (!cleanTag || !cleanPat) return false;
  if (cleanPat === '*') return true;
  if (cleanPat.endsWith('.*')) {
    const prefix = cleanPat.slice(0, -2);
    return cleanTag === prefix || cleanTag.startsWith(`${prefix}.`);
  }
  return cleanTag === cleanPat || cleanTag.startsWith(`${cleanPat}.`);
}

export function matchesTagPattern(tag: string | undefined, pattern: string): boolean {
  if (!tag) return false;
  const parts = pattern
    .split('|')
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.some((p) => matchesSinglePattern(tag, p));
}

/**
 * Returns specificity rank for sorting sections so narrow leaf sections are
 * sampled before broad wildcards (preventing starvation across overlapping patterns).
 * Higher number = more specific.
 */
export function getPatternSpecificity(pattern: string): number {
  const parts = pattern
    .split('|')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return 0;

  let score = 0;
  for (const part of parts) {
    if (part === '*') {
      score += 0;
    } else if (part.endsWith('.*')) {
      const segs = part.slice(0, -2).split('.').length;
      score += segs * 10;
    } else {
      const segs = part.split('.').length;
      score += segs * 10 + 5;
    }
  }
  // Single pattern is strictly more specific than multi-clause OR pattern of equal average depth
  return Math.round(score / parts.length) - (parts.length - 1) * 3;
}

export function sortSectionsBySpecificity(
  sections: ProfileSection[],
): Array<{ section: ProfileSection; originalIndex: number }> {
  return sections
    .map((section, originalIndex) => ({ section, originalIndex }))
    .sort(
      (a, b) =>
        getPatternSpecificity(b.section.tagPattern) - getPatternSpecificity(a.section.tagPattern) ||
        a.originalIndex - b.originalIndex,
    );
}

export function getAllTaxonomyTagIds(
  taxonomy: TaxonomyFile,
  extraTags: AddonExtraTag[] = [],
): Set<string> {
  const ids = new Set<string>();
  for (const topic of taxonomy.topics) {
    ids.add(topic.id);
    for (const sub of topic.subtopics) {
      ids.add(sub.id);
    }
  }
  for (const extra of extraTags) {
    ids.add(extra.id);
  }
  return ids;
}

export interface ResolvedTaxonomyLabel {
  id: string;
  nameTh: string;
  nameEn: string;
  parentTopic?: TaxonomyTopic;
}

export function resolveTaxonomyLabel(
  tagId: string,
  taxonomy?: TaxonomyFile,
  extraTags: AddonExtraTag[] = [],
): ResolvedTaxonomyLabel | undefined {
  if (!taxonomy) return undefined;
  for (const topic of taxonomy.topics) {
    if (topic.id === tagId) {
      return { id: topic.id, nameTh: topic.nameTh, nameEn: topic.nameEn, parentTopic: topic };
    }
    for (const sub of topic.subtopics) {
      if (sub.id === tagId) {
        return { id: sub.id, nameTh: sub.nameTh, nameEn: sub.nameEn, parentTopic: topic };
      }
    }
  }
  const extra = extraTags.find((e) => e.id === tagId);
  if (extra) {
    const parent = taxonomy.topics.find((t) => t.id === extra.parentTopicId);
    return { id: extra.id, nameTh: extra.nameTh, nameEn: extra.nameEn, parentTopic: parent };
  }
  return undefined;
}
