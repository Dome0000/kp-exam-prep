import type { DifficultyLevel, Question } from '@/packs/schema';
import { createRng } from './rng';

function buildUniqueChoicesWithUnit(
  correctValue: number,
  unit: string,
  offsets: number[],
  rng: ReturnType<typeof createRng>,
  prefix = '',
): { choices: string[]; answerIndex: number } {
  if (!Number.isInteger(correctValue) || correctValue <= 0) {
    throw new Error(`Percentage generator produced non-positive-integer answer: ${correctValue}`);
  }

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
  if (answerIndex < 0 || sorted.length !== 4) {
    throw new Error('Failed to build 4 unique percentage choices');
  }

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

  const items = [
    'เครื่องพิมพ์เอกสาร',
    'เก้าอี้สำนักงาน',
    'โต๊ะประชุม',
    'ตู้เก็บแฟ้ม',
    'โปรเจกเตอร์',
    'เครื่องสแกนเอกสาร',
  ];
  const itemName = rng.pick(items);

  if (level === 1) {
    const mode = rng.int(0, 2);

    if (mode === 0) {
      // Discount from list price -> net pay
      const listPrice = rng.pick([800, 1200, 1600, 2000, 2400, 3200, 4000, 4800]);
      const discountPct = rng.pick([5, 10, 15, 20, 25]);
      const discountAmount = (listPrice * discountPct) / 100;
      const expected = listPrice - discountAmount;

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

    if (mode === 1) {
      // VAT 7% inclusive total price
      const basePrice = rng.pick([1000, 1500, 2000, 2500, 3000, 4000, 5000, 6000]);
      const vatPct = 7;
      const vatAmount = (basePrice * vatPct) / 100;
      const expected = basePrice + vatAmount;

      if (!Number.isInteger(vatAmount) || expected !== basePrice + vatAmount) {
        throw new Error('Percentage self-verification failed (VAT)');
      }

      const { choices, answerIndex } = buildUniqueChoicesWithUnit(
        expected,
        'บาท',
        [-140, -70, -35, 35, 70, 140],
        rng,
      );

      return {
        id: `gen-percent-${seed}-${index}`,
        packId: 'pak-kor',
        subject: 'analytical',
        topic: 'general-math',
        subtopic: 'ภาษีมูลค่าเพิ่ม',
        difficulty: 1,
        type: 'single-choice',
        stem: `หน่วยงานจัดซื้อ${itemName}ในราคาก่อนภาษีมูลค่าเพิ่ม ${basePrice.toLocaleString('th-TH')} บาท หากต้องชำระภาษีมูลค่าเพิ่มร้อยละ ${vatPct} ยอดเงินที่ต้องชำระรวมภาษีเท่ากับกี่บาท`,
        choices,
        answer: answerIndex,
        explanation: `ภาษีมูลค่าเพิ่มร้อยละ ${vatPct} ของ ${basePrice.toLocaleString('th-TH')} บาท เท่ากับ (${basePrice.toLocaleString('th-TH')} × ${vatPct}) ÷ 100 = ${vatAmount.toLocaleString('th-TH')} บาท ดังนั้นยอดชำระรวมภาษีคือ ${basePrice.toLocaleString('th-TH')} + ${vatAmount.toLocaleString('th-TH')} = ${expected.toLocaleString('th-TH')} บาท`,
        references: [],
        tags: ['analytical', 'general-math', 'ร้อยละ', 'ภาษี', 'โจทย์สุ่มอัตโนมัติ'],
        source: 'original',
        reviewStatus: 'verified',
        version: 1,
      };
    }

    // Mode 2: Percentage of total candidates passing
    const total = rng.pick([200, 300, 400, 500, 600, 800, 1000]);
    const passPct = rng.pick([15, 20, 25, 30, 35, 40, 45]);
    const expected = (total * passPct) / 100;

    if (!Number.isInteger(expected) || Math.abs((expected / total) * 100 - passPct) > 1e-9) {
      throw new Error('Percentage self-verification failed (part of whole)');
    }

    const { choices, answerIndex } = buildUniqueChoicesWithUnit(
      expected,
      'คน',
      [-30, -20, -10, 10, 20, 30],
      rng,
    );

    return {
      id: `gen-percent-${seed}-${index}`,
      packId: 'pak-kor',
      subject: 'analytical',
      topic: 'general-math',
      subtopic: 'ร้อยละของจำนวนทั้งหมด',
      difficulty: 1,
      type: 'single-choice',
      stem: `ในการจัดอบรมหลักสูตรข้าราชการบรรจุใหม่มีผู้เข้าสอบวัดผลทั้งหมด ${total.toLocaleString('th-TH')} คน โดยมีผู้สอบผ่านเกณฑ์ร้อยละ ${passPct} จงหาจำนวนผู้สอบผ่านเกณฑ์ทั้งหมด`,
      choices,
      answer: answerIndex,
      explanation: `หาจำนวนผู้สอบผ่านเกณฑ์จากร้อยละ ${passPct} ของ ${total.toLocaleString('th-TH')} คน เท่ากับ (${total.toLocaleString('th-TH')} × ${passPct}) ÷ 100 = ${expected.toLocaleString('th-TH')} คน`,
      references: [],
      tags: ['analytical', 'general-math', 'ร้อยละ', 'โจทย์สุ่มอัตโนมัติ'],
      source: 'original',
      reviewStatus: 'verified',
      version: 1,
    };
  }

  if (level === 2) {
    const mode = rng.int(0, 2);

    if (mode === 0) {
      // Reverse cost price from selling price + profit%
      const cost = rng.pick([1000, 1200, 1500, 2000, 2500, 3000, 4000]);
      const profitPct = rng.pick([10, 15, 20, 25]);
      const sellPrice = (cost * (100 + profitPct)) / 100;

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

    if (mode === 1) {
      // Consecutive discounts (d1% then d2%)
      const listPrice = rng.pick([2000, 4000, 5000, 6000, 8000, 10000]);
      const d1 = rng.pick([10, 20, 25]);
      const d2 = rng.pick([10, 20]);
      const afterFirst = (listPrice * (100 - d1)) / 100;
      const expected = (afterFirst * (100 - d2)) / 100;

      if (
        !Number.isInteger(afterFirst) ||
        !Number.isInteger(expected) ||
        Math.abs(expected - listPrice * (1 - d1 / 100) * (1 - d2 / 100)) > 1e-9
      ) {
        throw new Error('Percentage self-verification failed (consecutive discounts)');
      }

      const naiveCombined = (listPrice * (100 - (d1 + d2))) / 100;
      const { choices, answerIndex } = buildUniqueChoicesWithUnit(
        expected,
        'บาท',
        [naiveCombined - expected, -200, -100, 100, 200, 300],
        rng,
      );

      return {
        id: `gen-percent-${seed}-${index}`,
        packId: 'pak-kor',
        subject: 'analytical',
        topic: 'general-math',
        subtopic: 'ส่วนลดต่อเนื่อง',
        difficulty: 2,
        type: 'single-choice',
        stem: `ร้านค้าติดป้ายราคา${itemName}ไว้ ${listPrice.toLocaleString('th-TH')} บาท จัดโปรโมชันลดราคารอบแรกร้อยละ ${d1} และลดเพิ่มให้หน่วยงานราชการอีกร้อยละ ${d2} จากราคาที่ลดแล้ว หน่วยงานต้องชำระเงินกี่บาท`,
        choices,
        answer: answerIndex,
        explanation: `ลดราคาครั้งแรกร้อยละ ${d1} คงเหลือ ${listPrice.toLocaleString('th-TH')} × ${(100 - d1) / 100} = ${afterFirst.toLocaleString('th-TH')} บาท จากนั้นลดเพิ่มอีกร้อยละ ${d2} จากฐานใหม่ คงเหลือยอดชำระ ${afterFirst.toLocaleString('th-TH')} × ${(100 - d2) / 100} = ${expected.toLocaleString('th-TH')} บาท`,
        references: [],
        tags: ['analytical', 'general-math', 'ร้อยละ', 'ส่วนลดต่อเนื่อง', 'โจทย์สุ่มอัตโนมัติ'],
        source: 'original',
        reviewStatus: 'verified',
        version: 1,
      };
    }

    // Mode 2: Ratio + percentage problem
    const ratioPair = rng.pick([
      [3, 2],
      [5, 3],
      [4, 1],
      [7, 3],
    ] as const);
    const [rA, rB] = ratioPair;
    const partUnit = rng.pick([20, 40, 60, 80]);
    const totalStaff = (rA + rB) * partUnit;
    const groupA = rA * partUnit;
    const pctA = rng.pick([20, 25, 40, 50]);
    const expected = (groupA * pctA) / 100;

    if (!Number.isInteger(expected) || groupA + rB * partUnit !== totalStaff) {
      throw new Error('Percentage self-verification failed (ratio+pct)');
    }

    const { choices, answerIndex } = buildUniqueChoicesWithUnit(
      expected,
      'คน',
      [-20, -10, -5, 5, 10, 20],
      rng,
    );

    return {
      id: `gen-percent-${seed}-${index}`,
      packId: 'pak-kor',
      subject: 'analytical',
      topic: 'general-math',
      subtopic: 'อัตราส่วนและร้อยละ',
      difficulty: 2,
      type: 'single-choice',
      stem: `หน่วยงานแห่งหนึ่งมีบุคลากรทั้งหมด ${totalStaff.toLocaleString('th-TH')} คน โดยมีอัตราส่วนบุคลากรสายวิชาการต่อสายสนับสนุนเท่ากับ ${rA} : ${rB} หากบุคลากรสายวิชาการร้อยละ ${pctA} จบการศึกษาระดับปริญญาโทขึ้นไป จะมีบุคลากรสายวิชาการที่จบปริญญาโทขึ้นไปกี่คน`,
      choices,
      answer: answerIndex,
      explanation: `ผลรวมอัตราส่วนคือ ${rA} + ${rB} = ${rA + rB} ส่วน (1 ส่วนเท่ากับ ${totalStaff} ÷ ${rA + rB} = ${partUnit} คน) ดังนั้นบุคลากรสายวิชาการมี ${rA} × ${partUnit} = ${groupA} คน เมื่อคิดร้อยละ ${pctA} จะเท่ากับ (${groupA} × ${pctA}) ÷ 100 = ${expected} คน`,
      references: [],
      tags: ['analytical', 'general-math', 'ร้อยละ', 'อัตราส่วน', 'โจทย์สุ่มอัตโนมัติ'],
      source: 'original',
      reviewStatus: 'verified',
      version: 1,
    };
  }

  // Level 3: 3 advanced percentage problem types
  const mode = rng.int(0, 2);

  if (mode === 0) {
    // Percentage increase from base year
    const base = rng.pick([200, 250, 400, 500, 800]);
    const incPct = rng.pick([15, 20, 25, 30, 40, 50]);
    const newValue = (base * (100 + incPct)) / 100;
    const diff = newValue - base;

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

  if (mode === 1) {
    // Compound two-year percentage growth (reverse original principal / salary)
    const rate = rng.pick([10, 20]);
    const original = rng.pick([10000, 15000, 20000, 25000, 30000]);
    const afterYear1 = (original * (100 + rate)) / 100;
    const afterYear2 = (afterYear1 * (100 + rate)) / 100;
    const multiplier = ((100 + rate) / 100) ** 2;

    if (
      !Number.isInteger(afterYear2) ||
      Math.abs(afterYear2 / multiplier - original) > 1e-6
    ) {
      throw new Error('Percentage self-verification failed (compound reverse)');
    }

    const { choices, answerIndex } = buildUniqueChoicesWithUnit(
      original,
      'บาท',
      [-2000, -1000, -500, 500, 1000, 2000],
      rng,
    );

    return {
      id: `gen-percent-${seed}-${index}`,
      packId: 'pak-kor',
      subject: 'analytical',
      topic: 'general-math',
      subtopic: 'ร้อยละทบต้นสองช่วงเวลา',
      difficulty: 3,
      type: 'single-choice',
      stem: `งบประมาณโครงการด้านดิจิทัลได้รับการปรับเพิ่มร้อยละ ${rate} ในปีที่ 1 และปรับเพิ่มจากฐานใหม่อีกร้อยละ ${rate} ในปีที่ 2 หากปีที่ 2 มีงบประมาณทั้งสิ้น ${afterYear2.toLocaleString('th-TH')} บาท จงหางบประมาณตั้งต้นก่อนการปรับเพิ่มในปีที่ 1`,
      choices,
      answer: answerIndex,
      explanation: `ให้งบประมาณตั้งต้นคือ x บาท เมื่อปรับเพิ่มทบต้นร้อยละ ${rate} สองปีซ้อน จะได้ x × ${(100 + rate) / 100} × ${(100 + rate) / 100} = ${multiplier.toFixed(2)}x ตั้งสมการ ${multiplier.toFixed(2)}x = ${afterYear2.toLocaleString('th-TH')} จะได้ x = ${afterYear2.toLocaleString('th-TH')} ÷ ${multiplier.toFixed(2)} = ${original.toLocaleString('th-TH')} บาท`,
      references: [],
      tags: ['analytical', 'general-math', 'ร้อยละ', 'ทบต้น', 'โจทย์สุ่มอัตโนมัติ'],
      source: 'original',
      reviewStatus: 'verified',
      version: 1,
    };
  }

  // Mode 2: Markup m% then discount d% -> net profit%
  const pair = rng.pick([
    [30, 10],
    [40, 15],
    [40, 20],
    [50, 10],
    [50, 20],
    [60, 15],
    [60, 25],
    [25, 12],
  ] as const);
  const [markupPct, discountPct] = pair;
  const markedPrice = 100 + markupPct;
  const sellIndex = (markedPrice * (100 - discountPct)) / 100;
  const netProfitPct = sellIndex - 100;

  if (!Number.isInteger(netProfitPct) || netProfitPct <= 0) {
    throw new Error('Percentage self-verification failed (markup+discount)');
  }

  const naiveDiff = markupPct - discountPct;
  const { choices, answerIndex } = buildUniqueChoicesWithUnit(
    netProfitPct,
    '',
    [naiveDiff - netProfitPct, -6, -4, -2, 2, 4, 6],
    rng,
    'ร้อยละ ',
  );

  return {
    id: `gen-percent-${seed}-${index}`,
    packId: 'pak-kor',
    subject: 'analytical',
    topic: 'general-math',
    subtopic: 'ตั้งราคาขายและส่วนลด',
    difficulty: 3,
    type: 'single-choice',
    stem: `ผู้จำหน่ายตั้งราคาป้าย${itemName}สูงกว่าราคาทุนร้อยละ ${markupPct} แต่เมื่อจำหน่ายจริงได้ลดราคาจากป้ายให้ผู้ซื้อร้อยละ ${discountPct} ผู้จำหน่ายยังคงได้กำไรสุทธิร้อยละเท่าใดของราคาทุน`,
    choices,
    answer: answerIndex,
    explanation: `สมมติราคาทุนเท่ากับ 100 บาท จะตั้งราคาป้ายไว้ที่ ${markedPrice} บาท เมื่อลดราคาจากป้ายร้อยละ ${discountPct} จะขายในราคา ${markedPrice} × ${(100 - discountPct) / 100} = ${sellIndex} บาท จึงได้กำไรสุทธิ ${sellIndex} − 100 = ร้อยละ ${netProfitPct} ของราคาทุน`,
    references: [],
    tags: ['analytical', 'general-math', 'ร้อยละ', 'กำไรขาดทุน', 'โจทย์สุ่มอัตโนมัติ'],
    source: 'original',
    reviewStatus: 'verified',
    version: 1,
  };
}
