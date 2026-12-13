import { describe, expect, it } from 'vitest';
import {
  getPatternSpecificity,
  matchesTagPattern,
  sortSectionsBySpecificity,
} from '@/packs/taxonomy';

describe('Taxonomy tag matching & specificity ordering', () => {
  it('matches exact tags, prefix wildcards, union patterns, and universal wildcard', () => {
    expect(matchesTagPattern('network.ip-subnetting', 'network.ip-subnetting')).toBe(true);
    expect(matchesTagPattern('network.osi-tcpip', 'network.ip-subnetting')).toBe(false);

    expect(matchesTagPattern('network.ip-subnetting', 'network.*')).toBe(true);
    expect(matchesTagPattern('law.pdpa.roles-lawful-basis', 'law.pdpa.*')).toBe(true);
    expect(matchesTagPattern('law.pdpa.roles-lawful-basis', 'law.*')).toBe(true);
    expect(matchesTagPattern('database.sql', 'network.*')).toBe(false);

    expect(
      matchesTagPattern(
        'law.cybersecurity.threat-levels',
        'law.pdpa.*|law.computer-crime.*|law.cybersecurity.*',
      ),
    ).toBe(true);
    expect(matchesTagPattern('hardware.number-systems', '*')).toBe(true);
  });

  it('orders exact patterns ahead of prefix wildcards and union patterns', () => {
    const exactScore = getPatternSpecificity('law.digital-government.e-admin-2565');
    const prefixScore = getPatternSpecificity('law.digital-government.*');
    const unionScore = getPatternSpecificity('law.pdpa.*|law.cybersecurity.*');
    const wildcardScore = getPatternSpecificity('*');

    expect(exactScore).toBeGreaterThan(prefixScore);
    expect(prefixScore).toBeGreaterThan(unionScore);
    expect(unionScore).toBeGreaterThan(wildcardScore);

    const sorted = sortSectionsBySpecificity([
      { labelTh: 'all', tagPattern: '*', items: 5, scorePerItem: 2 },
      { labelTh: 'prefix', tagPattern: 'law.pdpa.*', items: 5, scorePerItem: 2 },
      { labelTh: 'exact', tagPattern: 'law.pdpa.roles-lawful-basis', items: 2, scorePerItem: 2 },
    ]);

    expect(sorted[0]?.section.labelTh).toBe('exact');
    expect(sorted[1]?.section.labelTh).toBe('prefix');
    expect(sorted[2]?.section.labelTh).toBe('all');
  });
});
