import type { KeywordDictionary, ProfileSection } from '@/packs/schema';

export type MatchConfidence = 'high' | 'medium' | 'low' | 'unmatched';

export interface SyllabusTagCandidate {
  tagPattern: string;
  labelTh: string;
  score: number;
  matchedTerms: string[];
  recommendedAddonId?: string;
}

export interface ParsedSyllabusLine {
  lineNumber: number;
  rawLine: string;
  cleanedLine: string;
  selectedTagPattern: string | null;
  selectedLabelTh: string;
  confidence: MatchConfidence;
  candidates: SyllabusTagCandidate[];
  recommendedAddonIds: string[];
  includeInProfile: boolean;
}

export interface SyllabusParseResult {
  lines: ParsedSyllabusLine[];
  matchedCount: number;
  unmatchedCount: number;
  recommendedAddonIds: string[];
}

const THAI_DIGITS = '๐๑๒๓๔๕๖๗๘๙';

export function normalizeThaiText(input: string): string {
  let out = input.normalize('NFC');
  out = out.replace(/[๐-๙]/g, (ch) => String(THAI_DIGITS.indexOf(ch)));
  return out.replace(/\s+/g, ' ').trim();
}

function cleanBulletPrefix(line: string): string {
  return line
    .replace(/^\s*(?:\(?\d+(?:\.\d+)*\)?[.)]?|[-–—•*▪►])\s*/, '')
    .trim();
}

function scoreRuleAgainstLine(
  normalizedLower: string,
  rule: KeywordDictionary['rules'][number],
): SyllabusTagCandidate | null {
  let score = 0;
  const matchedTerms: string[] = [];

  for (const phrase of rule.exactPhrases) {
    const p = normalizeThaiText(phrase).toLowerCase();
    if (p && normalizedLower.includes(p)) {
      score += 10;
      matchedTerms.push(phrase);
    }
  }

  for (const acr of rule.acronyms) {
    const a = normalizeThaiText(acr).toLowerCase();
    if (!a) continue;
    const escaped = a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = /^[a-z0-9./-]+$/i.test(a)
      ? new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i')
      : new RegExp(escaped, 'i');
    if (regex.test(normalizedLower)) {
      score += 6;
      matchedTerms.push(acr);
    }
  }

  for (const kw of rule.keywords) {
    const k = normalizeThaiText(kw).toLowerCase();
    if (k && normalizedLower.includes(k)) {
      score += 3;
      matchedTerms.push(kw);
    }
  }

  if (score === 0) return null;

  return {
    tagPattern: rule.tagPattern,
    labelTh: rule.labelTh,
    score,
    matchedTerms: Array.from(new Set(matchedTerms)),
    recommendedAddonId: rule.recommendedAddonId,
  };
}

/**
 * Pure client-side offline syllabus-to-taxonomy parser.
 * Uses only the bundled KeywordDictionary — zero backend or external AI APIs.
 */
export function parseSyllabusText(
  rawText: string,
  dictionary: KeywordDictionary,
): SyllabusParseResult {
  const rawLines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length >= 3);

  const parsedLines: ParsedSyllabusLine[] = [];
  const addonSet = new Set<string>();

  rawLines.forEach((rawLine, idx) => {
    const cleaned = cleanBulletPrefix(normalizeThaiText(rawLine));
    if (cleaned.length < 3) return;

    const lower = cleaned.toLowerCase();
    const candidates: SyllabusTagCandidate[] = [];

    for (const rule of dictionary.rules) {
      const hit = scoreRuleAgainstLine(lower, rule);
      if (hit) candidates.push(hit);
    }

    candidates.sort((a, b) => b.score - a.score);

    // If a single line explicitly names multiple strong matches (e.g., 3+ statutes in one bullet),
    // combine top strong patterns into a union tagPattern so no statute is lost!
    const strongMatches = candidates.filter((c) => c.score >= 10);
    let selectedTagPattern: string | null = null;
    let selectedLabelTh = 'ยังจับคู่หัวข้อไม่ได้ (เลือกเองด้านล่าง)';
    let confidence: MatchConfidence = 'unmatched';
    const lineAddons: string[] = [];

    if (strongMatches.length >= 2) {
      selectedTagPattern = Array.from(new Set(strongMatches.map((m) => m.tagPattern))).join('|');
      selectedLabelTh = strongMatches.map((m) => m.labelTh).join(' + ');
      confidence = 'high';
      for (const m of strongMatches) {
        if (m.recommendedAddonId) {
          lineAddons.push(m.recommendedAddonId);
          addonSet.add(m.recommendedAddonId);
        }
      }
    } else if (candidates.length > 0) {
      const top = candidates[0]!;
      selectedTagPattern = top.tagPattern;
      selectedLabelTh = top.labelTh;
      confidence = top.score >= 10 ? 'high' : top.score >= 5 ? 'medium' : 'low';
      if (top.recommendedAddonId) {
        lineAddons.push(top.recommendedAddonId);
        addonSet.add(top.recommendedAddonId);
      }
    }

    parsedLines.push({
      lineNumber: idx + 1,
      rawLine,
      cleanedLine: cleaned,
      selectedTagPattern,
      selectedLabelTh,
      confidence,
      candidates,
      recommendedAddonIds: Array.from(new Set(lineAddons)),
      includeInProfile: selectedTagPattern !== null,
    });
  });

  const matchedCount = parsedLines.filter((l) => l.selectedTagPattern !== null).length;
  return {
    lines: parsedLines,
    matchedCount,
    unmatchedCount: parsedLines.length - matchedCount,
    recommendedAddonIds: Array.from(addonSet),
  };
}

/**
 * Aggregates confirmed parsed lines into deduplicated ProfileSection entries
 * with an evenly distributed target item count (default 50 items).
 */
export function buildSectionsFromParsedLines(
  lines: ParsedSyllabusLine[],
  totalTargetItems = 50,
  scorePerItem = 4,
): ProfileSection[] {
  const active = lines.filter((l) => l.includeInProfile && l.selectedTagPattern);
  if (active.length === 0) return [];

  // Merge duplicate tagPatterns so sections stay cleanly non-overlapping
  const grouped = new Map<string, { labelTh: string; count: number }>();
  for (const line of active) {
    const pattern = line.selectedTagPattern!;
    const existing = grouped.get(pattern);
    if (existing) {
      existing.count += 1;
    } else {
      grouped.set(pattern, { labelTh: line.selectedLabelTh, count: 1 });
    }
  }

  const entries = Array.from(grouped.entries());
  const totalWeight = entries.reduce((sum, [, v]) => sum + v.count, 0);

  let remaining = Math.max(entries.length, totalTargetItems);
  const sections: ProfileSection[] = entries.map(([tagPattern, meta], idx) => {
    const isLast = idx === entries.length - 1;
    const proportional = Math.max(1, Math.round((meta.count / totalWeight) * totalTargetItems));
    const items = isLast
      ? Math.max(1, remaining)
      : Math.max(1, Math.min(proportional, remaining - (entries.length - 1 - idx)));
    remaining -= items;

    return {
      id: `custom-sec-${idx + 1}`,
      labelTh: meta.labelTh,
      tagPattern,
      items,
      scorePerItem,
    };
  });

  return sections;
}
