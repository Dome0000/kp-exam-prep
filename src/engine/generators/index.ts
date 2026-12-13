import type { DifficultyLevel, Question } from '@/packs/schema';
import { generateNumberSeriesQuestion } from './numberSeriesGenerator';
import { generateNumberSystemsQuestion } from './numberSystemsGenerator';
import { generatePercentageQuestion } from './percentageGenerator';
import { generateSqlQuestion } from './sqlGenerator';
import { generateSubnettingQuestion } from './subnettingGenerator';

export type GeneratorKind =
  | 'number-series'
  | 'percentage'
  | 'mixed'
  | 'subnetting'
  | 'sql'
  | 'number-systems'
  | 'cs-mixed';

export {
  generateNumberSeriesQuestion,
  generateNumberSystemsQuestion,
  generatePercentageQuestion,
  generateSqlQuestion,
  generateSubnettingQuestion,
};

export const GENERATOR_PATTERNS = {
  'number-series': [
    'อนุกรมผลต่างสองชั้น',
    'อนุกรมบวกลบสลับ',
    'อนุกรมเรขาคณิต',
    'อนุกรมลดลง',
    'อนุกรมคูณแล้วบวก',
    'อนุกรมสะสมสองพจน์',
    'อนุกรมผลต่างจำนวนเฉพาะ',
    'อนุกรมผลต่างกำลังสอง',
    'อนุกรมกำลังสอง',
    'อนุกรมซ้อนสองชุด',
    'อนุกรมสะสมสามพจน์',
    'อนุกรมตัวคูณเพิ่ม',
  ],
  percentage: [
    'ร้อยละและส่วนลด',
    'ภาษีมูลค่าเพิ่ม',
    'ร้อยละของจำนวนทั้งหมด',
    'กำไรขาดทุนและราคาทุน',
    'ส่วนลดต่อเนื่อง',
    'อัตราส่วนและร้อยละ',
    'ร้อยละการเปลี่ยนแปลง',
    'ร้อยละทบต้นสองช่วงเวลา',
    'ตั้งราคาขายและส่วนลด',
  ],
  subnetting: [
    'CIDR และ Subnet Mask',
    'จำนวน Usable Hosts',
    'Network ID และ Broadcast',
    'การออกแบบซับเน็ต (VLSM)',
    'จำนวนซับเน็ตย่อย',
    'Host แรกและ Host สุดท้าย',
    'ซับเน็ตข้ามอ็อกเท็ต (CIDR /21–/23)',
    'ตรวจสอบ IP ในซับเน็ตเดียวกัน',
  ],
  sql: [
    'SQL WHERE และ ORDER BY',
    'SQL เงื่อนไข IS NULL',
    'SQL ฟังก์ชัน AVG',
    'SQL GROUP BY และ HAVING',
    'ทำนายผลลัพธ์ GROUP BY + HAVING',
    'SQL เงื่อนไข AND',
    'SQL INNER JOIN กับ LEFT JOIN',
    'SQL Subquery (Scalar)',
  ],
  'number-systems': [
    'แปลงฐานสิบเป็นฐานสอง',
    'แปลงฐานสองเป็นฐานสิบหก',
    'แปลงฐานสิบเป็นฐานแปด',
    'แปลงฐานสองเป็นฐานแปด',
    'แปลงฐานสิบหกเป็นฐานสิบ',
    'หน่วยความจุข้อมูล (IEC ฐานสอง)',
    'แปลงฐานแปดเป็นฐานสิบ',
    'แปลงฐานแปดเป็นฐานสิบหก',
    'คำนวณเวลาส่งข้อมูล (Byte vs bit)',
    'ประเมินพื้นที่จัดเก็บ Log 90 วัน',
  ],
} as const;

export function generateProceduralQuestions(params: {
  kind: GeneratorKind;
  seed: number;
  count: number;
  difficulty?: DifficultyLevel;
}): Question[] {
  const results: Question[] = [];
  for (let i = 0; i < params.count; i += 1) {
    let resolvedKind: Exclude<GeneratorKind, 'mixed' | 'cs-mixed'>;
    if (params.kind === 'mixed') {
      resolvedKind = i % 2 === 0 ? 'number-series' : 'percentage';
    } else if (params.kind === 'cs-mixed') {
      const cycle: ('subnetting' | 'sql' | 'number-systems')[] = [
        'subnetting',
        'sql',
        'number-systems',
      ];
      resolvedKind = cycle[i % cycle.length]!;
    } else {
      resolvedKind = params.kind;
    }

    if (resolvedKind === 'number-series') {
      results.push(generateNumberSeriesQuestion(params.seed, i, params.difficulty));
    } else if (resolvedKind === 'percentage') {
      results.push(generatePercentageQuestion(params.seed, i, params.difficulty));
    } else if (resolvedKind === 'subnetting') {
      results.push(generateSubnettingQuestion(params.seed, i, params.difficulty));
    } else if (resolvedKind === 'sql') {
      results.push(generateSqlQuestion(params.seed, i, params.difficulty));
    } else {
      results.push(generateNumberSystemsQuestion(params.seed, i, params.difficulty));
    }
  }
  return results;
}
