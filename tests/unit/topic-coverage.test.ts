import { describe, expect, it } from 'vitest';
import { computeProfileTopicCoverage } from '@/engine/topicCoverage';
import { resolvePackWithProfile } from '@/packs/profileResolver';
import { getBuiltInProfile } from '@/packs/registry';

describe('Weighted Topic Coverage analytics', () => {
  it('computes section weights, mastery %, and flags high-weight weak topics', async () => {
    const profile = getBuiltInProfile('bma-2568')!;
    const pack = await resolvePackWithProfile('phase-b-computer-core', profile);

    const coverage = computeProfileTopicCoverage(profile, pack.questions, [
      // Strong in database (100% accuracy)
      { taxonomyTag: 'database.sql', attempts: 5, correct: 5, accuracy: 100 },
      // Weak in AI/cloud-emerging (25% accuracy, weight >= 10%)
      { taxonomyTag: 'cloud-emerging.ai', attempts: 4, correct: 1, accuracy: 25 },
    ]);

    expect(coverage.totalItems).toBe(50);
    expect(coverage.totalMaxScore).toBe(200);
    expect(coverage.overallWeightedReadinessPct).toBeGreaterThan(0);

    const dbSec = coverage.sections.find((s) => s.tagPattern === 'database.*');
    expect(dbSec?.masteryPct).toBe(100);
    expect(dbSec?.isHighWeightWeak).toBe(false);

    const aiSec = coverage.sections.find((s) => s.tagPattern === 'cloud-emerging.*');
    expect(aiSec?.masteryPct).toBe(25);
    expect(aiSec?.isHighWeightWeak).toBe(true);
    expect(coverage.highWeightWeakSections.some((s) => s.tagPattern === 'cloud-emerging.*')).toBe(
      true,
    );
  });
});
