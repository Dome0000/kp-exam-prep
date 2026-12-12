import type { DifficultyLevel, Question } from '@/packs/schema';
import { generateNumberSeriesQuestion } from './numberSeriesGenerator';
import { generatePercentageQuestion } from './percentageGenerator';

export type GeneratorKind = 'number-series' | 'percentage' | 'mixed';

export { generateNumberSeriesQuestion, generatePercentageQuestion };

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
} as const;

export function generateProceduralQuestions(params: {
  kind: GeneratorKind;
  seed: number;
  count: number;
  difficulty?: DifficultyLevel;
}): Question[] {
  const results: Question[] = [];
  for (let i = 0; i < params.count; i += 1) {
    const resolvedKind =
      params.kind === 'mixed' ? (i % 2 === 0 ? 'number-series' : 'percentage') : params.kind;
    if (resolvedKind === 'number-series') {
      results.push(generateNumberSeriesQuestion(params.seed, i, params.difficulty));
    } else {
      results.push(generatePercentageQuestion(params.seed, i, params.difficulty));
    }
  }
  return results;
}
