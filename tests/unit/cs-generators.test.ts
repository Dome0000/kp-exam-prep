import { describe, expect, it } from 'vitest';
import {
  GENERATOR_PATTERNS,
  generateNumberSystemsQuestion,
  generateProceduralQuestions,
  generateSqlQuestion,
  generateSubnettingQuestion,
} from '@/engine/generators';
import {
  toOctal,
  toPaddedBinary8,
  toUpperHex,
} from '@/engine/generators/numberSystemsGenerator';
import {
  evaluateAvgFilterCount,
  evaluateAvgSalary,
  evaluateGroupByDeptSum,
  evaluateIsNullCount,
  evaluateJoinRowCount,
  evaluateSubqueryAboveAvg,
  evaluateWhereCount,
} from '@/engine/generators/sqlGenerator';
import {
  computeSubnetInfo,
  intToIpv4,
  ipv4ToInt,
  prefixToMaskInt,
} from '@/engine/generators/subnettingGenerator';
import { QuestionSchema } from '@/packs/schema';

const THAI_CHAR_RE = /[\u0E00-\u0E7F]/;

describe('CS Procedural Generators (Subnetting, SQL, Number Systems)', () => {
  it('verifies core IPv4 subnetting bitwise math helpers (ipv4ToInt, intToIpv4, prefixToMaskInt, computeSubnetInfo)', () => {
    expect(ipv4ToInt([192, 168, 1, 1])).toBe(0xc0a80101);
    expect(intToIpv4(0xc0a80101)).toBe('192.168.1.1');
    expect(intToIpv4(prefixToMaskInt(0))).toBe('0.0.0.0');
    expect(intToIpv4(prefixToMaskInt(24))).toBe('255.255.255.0');
    expect(intToIpv4(prefixToMaskInt(22))).toBe('255.255.252.0');
    expect(intToIpv4(prefixToMaskInt(30))).toBe('255.255.255.252');
    expect(intToIpv4(prefixToMaskInt(32))).toBe('255.255.255.255');

    const info = computeSubnetInfo([172, 16, 45, 77], 27);
    expect(intToIpv4(info.maskInt)).toBe('255.255.255.224');
    expect(intToIpv4(info.networkInt)).toBe('172.16.45.64');
    expect(intToIpv4(info.broadcastInt)).toBe('172.16.45.95');
    expect(info.totalAddresses).toBe(32);
    expect(info.usableHosts).toBe(30);
    expect(intToIpv4(info.firstHostInt)).toBe('172.16.45.65');
    expect(intToIpv4(info.lastHostInt)).toBe('172.16.45.94');

    const supernet = computeSubnetInfo([172, 20, 13, 200], 22);
    expect(intToIpv4(supernet.networkInt)).toBe('172.20.12.0');
    expect(intToIpv4(supernet.broadcastInt)).toBe('172.20.15.255');
    expect(supernet.usableHosts).toBe(1022);

    const p30 = computeSubnetInfo([10, 0, 0, 5], 30);
    expect(intToIpv4(p30.networkInt)).toBe('10.0.0.4');
    expect(intToIpv4(p30.broadcastInt)).toBe('10.0.0.7');
    expect(p30.usableHosts).toBe(2);
  });

  it('verifies number system conversion helpers (toPaddedBinary8, toUpperHex, toOctal)', () => {
    for (let n = 0; n <= 255; n += 1) {
      const bin = toPaddedBinary8(n);
      expect(bin).toHaveLength(8);
      expect(Number.parseInt(bin, 2)).toBe(n);

      const hex = toUpperHex(n);
      expect(hex).toBe(hex.toUpperCase());
      expect(Number.parseInt(hex, 16)).toBe(n);

      const oct = toOctal(n);
      expect(Number.parseInt(oct, 8)).toBe(n);
    }
    expect(toOctal(0)).toBe('0');
    expect(toOctal(64)).toBe('100');
    expect(toOctal(255)).toBe('377');
    expect(toOctal(511)).toBe('777');
    expect(() => toOctal(-1)).toThrow();
    expect(() => toOctal(3.5)).toThrow();
  });

  it('verifies mini relational SQL evaluator helpers (WHERE, GROUP BY, JOIN, AVG, IS NULL, Subquery)', () => {
    const depts = [
      { dept_id: 1, dept_name: 'กองไอที' },
      { dept_id: 2, dept_name: 'กองคลัง' },
      { dept_id: 3, dept_name: 'กองว่าง' },
    ];
    const staff = [
      { emp_id: 1, full_name: 'ก', dept_id: 1, salary: 30000, years_service: 3, bonus: 3000 },
      { emp_id: 2, full_name: 'ข', dept_id: 1, salary: 40000, years_service: 5, bonus: null },
      { emp_id: 3, full_name: 'ค', dept_id: 2, salary: 20000, years_service: 2, bonus: null },
    ];

    expect(evaluateWhereCount(staff, (r) => r.salary >= 30000 && r.years_service >= 4)).toBe(1);

    const grouped = evaluateGroupByDeptSum(staff, depts);
    expect(grouped.find((g) => g.dept_id === 1)?.total_salary).toBe(70000);
    expect(grouped.find((g) => g.dept_id === 1)?.emp_count).toBe(2);
    expect(evaluateJoinRowCount(depts, staff, 'INNER')).toBe(3);
    expect(evaluateJoinRowCount(depts, staff, 'LEFT')).toBe(4);

    expect(evaluateAvgSalary(staff)).toBe(30000);
    expect(evaluateAvgSalary([])).toBe(0);
    expect(evaluateAvgFilterCount(staff, (r, avg) => r.salary >= avg)).toBe(2);
    expect(evaluateIsNullCount(staff, 'bonus')).toBe(2);

    const aboveAvg = evaluateSubqueryAboveAvg(staff);
    expect(aboveAvg.map((r) => r.emp_id)).toEqual([2]);
  });

  it('passes 100+ deterministic seed fuzz tests across each explicit difficulty (1, 2, 3) and mixed mode', () => {
    const difficulties = [undefined, 1, 2, 3] as const;

    for (const difficulty of difficulties) {
      for (let seed = 1; seed <= 120; seed += 1) {
        const questions = [
          generateSubnettingQuestion(seed, seed % 11, difficulty),
          generateSqlQuestion(seed, seed % 11, difficulty),
          generateNumberSystemsQuestion(seed, seed % 11, difficulty),
        ];

        const duplicates = [
          generateSubnettingQuestion(seed, seed % 11, difficulty),
          generateSqlQuestion(seed, seed % 11, difficulty),
          generateNumberSystemsQuestion(seed, seed % 11, difficulty),
        ];

        for (let k = 0; k < questions.length; k += 1) {
          const q = questions[k]!;
          expect(q).toEqual(duplicates[k]);
          expect(() => QuestionSchema.parse(q)).not.toThrow();
          expect(new Set(q.choices).size).toBe(4);
          expect(q.answer).toBeGreaterThanOrEqual(0);
          expect(q.answer).toBeLessThanOrEqual(3);
          expect(q.reviewStatus).toBe('verified');
          expect(q.source).toBe('original');
          expect(q.explanation.length).toBeGreaterThanOrEqual(20);
          expect(THAI_CHAR_RE.test(q.explanation)).toBe(true);
          if (difficulty !== undefined) {
            expect(q.difficulty).toBe(difficulty);
          }
        }
      }
    }
  });

  it('reaches every pattern listed in GENERATOR_PATTERNS for subnetting, sql, and number-systems', () => {
    const subnetBatch = generateProceduralQuestions({
      kind: 'subnetting',
      seed: 2569,
      count: 240,
    });
    const sqlBatch = generateProceduralQuestions({
      kind: 'sql',
      seed: 2569,
      count: 240,
    });
    const numSysBatch = generateProceduralQuestions({
      kind: 'number-systems',
      seed: 2569,
      count: 240,
    });

    const seenSubnet = new Set(subnetBatch.map((q) => q.subtopic));
    for (const pattern of GENERATOR_PATTERNS.subnetting) {
      expect(seenSubnet.has(pattern)).toBe(true);
    }

    const seenSql = new Set(sqlBatch.map((q) => q.subtopic));
    for (const pattern of GENERATOR_PATTERNS.sql) {
      expect(seenSql.has(pattern)).toBe(true);
    }

    const seenNumSys = new Set(numSysBatch.map((q) => q.subtopic));
    for (const pattern of GENERATOR_PATTERNS['number-systems']) {
      expect(seenNumSys.has(pattern)).toBe(true);
    }
  });

  it('handles VLSM boundary prefixes (/22, /30), Octal round-trips, SQL IS NULL/Subquery, and cs-mixed', () => {
    // Verify VLSM boundary prefixes /22 and /30 are generated cleanly without distractor errors
    const level2Subnets = generateProceduralQuestions({
      kind: 'subnetting',
      seed: 42,
      count: 200,
      difficulty: 2,
    });
    const vlsmQuestions = level2Subnets.filter((q) => q.subtopic === 'การออกแบบซับเน็ต (VLSM)');
    expect(vlsmQuestions.length).toBeGreaterThan(0);
    expect(vlsmQuestions.some((q) => q.choices[q.answer]!.startsWith('/22'))).toBe(true);
    expect(vlsmQuestions.some((q) => q.choices[q.answer]!.startsWith('/30'))).toBe(true);

    // Verify cs-mixed across explicit difficulties
    for (const difficulty of [1, 2, 3] as const) {
      const mixed = generateProceduralQuestions({
        kind: 'cs-mixed',
        seed: 2569,
        count: 30,
        difficulty,
      });
      expect(mixed).toHaveLength(30);
      expect(mixed.every((q) => q.difficulty === difficulty)).toBe(true);
      expect(mixed.some((q) => q.taxonomyTag === 'network.ip-subnetting')).toBe(true);
      expect(mixed.some((q) => q.taxonomyTag === 'database.sql')).toBe(true);
      expect(mixed.some((q) => q.taxonomyTag === 'hardware.number-systems')).toBe(true);
    }
  });
});
