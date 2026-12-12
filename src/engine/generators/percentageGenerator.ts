import type { DifficultyLevel, Question } from '@/packs/schema';
import { createRng } from './rng';

function buildUniqueChoicesWithUnit(
  correctValue: number,
  unit: string,
  offsets: number[],
  rng: ReturnType<typeof createRng>,
  prefix = '',
): { choices: string[]; answerIndex: number } {
  const vals = new Set<number>([correctValue]);
  for (const offset of rng.shuffle(offsets)) {
    if (vals.size >= 4) break;
    const candidate = correctValue + offset;
    if (candidate > 0 && candidate !== correctValue) {
      vals.add(candidate);
    }
  }
  let step = 5;
  while (vals.size < 4) {
    vals.add(correctValue + step);
    step += 5;
  }

  const sorted = Array.from(vals).sort((a, b) => a - b);
  const answerIndex = sorted.indexOf(correctValue);
  return {
    choices: sorted.map((v) => `${prefix}${v.toLocaleString('th-TH')}${unit ? ` ${unit}` : ''}`),
    answerIndex,
  };
}

export function generatePercentageQuestion(
  seed: number,
  index: number,
  difficulty?: DifficultyLevel,
): Question {
  const rng = createRng(`percent-${seed}-${index}`);
  const level: DifficultyLevel = difficulty ?? (rng.pick([1, 2, 3]) as DifficultyLevel);

  const items = ['เครื่องพิมพ์เอกสาร', 'เก้าอี้สำนักงาน', 'โต๊ะประชุม', 'ตู้เก็บแฟ้ม', 'โปรเจกเตอร์'];
  const itemName = rng.pick(items);

  if (level === 1) {
    // Discount from list price -> net pay
    const listPrice = rng.pick([800, 1200, 1600, 2000, 2400, 3200, 4000, 4800]);
    const discountPct = rng.pick([5, 10, 15, 20, 25]);
    const discountAmount = (listPrice * discountPct) / 100;
    const expected = listPrice - discountAmount;

    // Self-verification
    if (Math.abs(expected - listPrice * (1 - discountPct / 100)) > 1e-9) {
      throw new Error('Percentage self-verification failed (discount)');
    }

    const { choices, answerIndex } = buildUniqueChoicesWithUnit(
      expected,
      'บาท',
      [-200, -100, -50, 50, 100, 200],
      rng,
    );

    return {
      id: `gen-percent-${seed}-${index}`,
      packId: 'pak-kor',
      subject: 'analytical',
      topic: 'general-math',
      subtopic: 'ร้อยละและส่วนลด',
      difficulty: 1,
      type: 'single-choice',
      stem: `สำนักงานจัดซื้อ${itemName}ราคาป้าย ${listPrice.toLocaleString('th-TH')} บาท หากร้านค้าลดราคาให้ร้อยละ ${discountPct} สำนักงานต้องชำระเงินกี่บาท`,
      choices,
      answer: answerIndex,
      explanation: `ส่วนลดร้อยละ ${discountPct} ของ ${listPrice.toLocaleString('th-TH')} บาท เท่ากับ (${listPrice.toLocaleString('th-TH')} × ${discountPct}) ÷ 100 = ${discountAmount.toLocaleString('th-TH')} บาท ดังนั้นยอดที่ต้องชำระคือ ${listPrice.toLocaleString('th-TH')} − ${discountAmount.toLocaleString('th-TH')} = ${expected.toLocaleString('th-TH')} บาท`,
      references: [],
      tags: ['analytical', 'general-math', 'ร้อยละ', 'โจทย์สุ่มอัตโนมัติ'],
      source: 'original',
      reviewStatus: 'verified',
      version: 1,
    };
  }

  if (level === 2) {
    // Reverse cost price from selling price + profit%
    const cost = rng.pick([1000, 1200, 1500, 2000, 2500, 3000, 4000]);
    const profitPct = rng.pick([10, 15, 20, 25]);
    const sellPrice = (cost * (100 + profitPct)) / 100;

    // Self-verification
    const recomputedCost = (sellPrice * 100) / (100 + profitPct);
    if (Math.abs(recomputedCost - cost) > 1e-9) {
      throw new Error('Percentage self-verification failed (reverse cost)');
    }

    const { choices, answerIndex } = buildUniqueChoicesWithUnit(
      cost,
      'บาท',
      [-300, -200, -100, 100, 200, 300],
      rng,
    );

    return {
      id: `gen-percent-${seed}-${index}`,
      packId: 'pak-kor',
      subject: 'analytical',
      topic: 'general-math',
      subtopic: 'กำไรขาดทุนและราคาทุน',
      difficulty: 2,
      type: 'single-choice',
      stem: `ร้านค้าขาย${itemName}ราคา ${sellPrice.toLocaleString('th-TH')} บาท ได้กำไรร้อยละ ${profitPct} จงหาราคาทุนของ${itemName}นี้`,
      choices,
      answer: answerIndex,
      explanation: `การได้กำไรร้อยละ ${profitPct} หมายถึงราคาขายเท่ากับ ${100 + profitPct}% ของราคาทุน ตั้งสมการ (${100 + profitPct}/100) × ทุน = ${sellPrice.toLocaleString('th-TH')} จะได้ราคาทุน = (${sellPrice.toLocaleString('th-TH')} × 100) ÷ ${100 + profitPct} = ${cost.toLocaleString('th-TH')} บาท`,
      references: [],
      tags: ['analytical', 'general-math', 'ร้อยละ', 'โจทย์สุ่มอัตโนมัติ'],
      source: 'original',
      reviewStatus: 'verified',
      version: 1,
    };
  }

  // Level 3: Percentage increase from base year
  const base = rng.pick([200, 250, 400, 500, 800]);
  const incPct = rng.pick([15, 20, 25, 30, 40, 50]);
  const newValue = (base * (100 + incPct)) / 100;
  const diff = newValue - base;

  // Self-verification
  const checkPct = (diff / base) * 100;
  if (Math.abs(checkPct - incPct) > 1e-9) {
    throw new Error('Percentage self-verification failed (pct increase)');
  }

  const { choices, answerIndex } = buildUniqueChoicesWithUnit(
    incPct,
    '',
    [-15, -10, -5, 5, 10, 15],
    rng,
    'ร้อยละ ',
  );

  return {
    id: `gen-percent-${seed}-${index}`,
    packId: 'pak-kor',
    subject: 'analytical',
    topic: 'general-math',
    subtopic: 'ร้อยละการเปลี่ยนแปลง',
    difficulty: 3,
    type: 'single-choice',
    stem: `จำนวนผู้มาติดต่อรับบริการออนไลน์ของหน่วยงานเพิ่มขึ้นจาก ${base.toLocaleString('th-TH')} ราย ในเดือนก่อน เป็น ${newValue.toLocaleString('th-TH')} ราย ในเดือนนี้ คิดเป็นเพิ่มขึ้นร้อยละเท่าใด`,
    choices,
    answer: answerIndex,
    explanation: `หาส่วนต่างที่เพิ่มขึ้นก่อน: ${newValue.toLocaleString('th-TH')} − ${base.toLocaleString('th-TH')} = ${diff.toLocaleString('th-TH')} ราย จากนั้นเทียบกับฐานเดือนก่อน: (${diff.toLocaleString('th-TH')} ÷ ${base.toLocaleString('th-TH')}) × 100 = ร้อยละ ${incPct}`,
    references: [],
    tags: ['analytical', 'general-math', 'ร้อยละ', 'โจทย์สุ่มอัตโนมัติ'],
    source: 'original',
    reviewStatus: 'verified',
    version: 1,
  };
}
