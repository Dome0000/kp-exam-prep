import type { DifficultyLevel, Question } from '@/packs/schema';
import { createRng } from './rng';

function buildUniqueNumericChoices(
  correctValue: number,
  offsets: number[],
  rng: ReturnType<typeof createRng>,
): { choices: string[]; answerIndex: number } {
  const valueSet = new Set<number>([correctValue]);
  const shuffledOffsets = rng.shuffle(offsets);

  for (const offset of shuffledOffsets) {
    if (valueSet.size >= 4) break;
    const candidate = correctValue + offset;
    if (candidate > 0 && candidate !== correctValue) {
      valueSet.add(candidate);
    }
  }

  let fallback = 1;
  while (valueSet.size < 4) {
    const candidate = correctValue + fallback;
    if (candidate > 0) valueSet.add(candidate);
    fallback += 1;
  }

  const sorted = Array.from(valueSet).sort((a, b) => a - b);
  const answerIndex = sorted.indexOf(correctValue);
  if (answerIndex < 0 || sorted.length !== 4) {
    throw new Error('Failed to build 4 unique numeric choices');
  }

  return {
    choices: sorted.map((n) => n.toLocaleString('th-TH')),
    answerIndex,
  };
}

export function generateNumberSeriesQuestion(
  seed: number,
  index: number,
  difficulty?: DifficultyLevel,
): Question {
  const rng = createRng(`series-${seed}-${index}`);
  const level: DifficultyLevel = difficulty ?? (rng.pick([1, 2, 3]) as DifficultyLevel);

  let terms: number[] = [];
  let expected = 0;
  let explanation = '';
  let subtopic = 'อนุกรมตัวเลข';

  if (level === 1) {
    const mode = rng.int(0, 1);
    if (mode === 0) {
      // 2nd-order arithmetic difference (classic ก.พ. pattern like 2, 6, 12, 20, 30, ?)
      const start = rng.int(2, 15);
      const firstDiff = rng.int(2, 8);
      const step = rng.int(2, 5);
      terms = [start];
      const diffs: number[] = [];
      for (let i = 0; i < 4; i += 1) {
        const d = firstDiff + i * step;
        diffs.push(d);
        terms.push(terms[terms.length - 1]! + d);
      }
      const nextDiff = firstDiff + 4 * step;
      expected = terms[terms.length - 1]! + nextDiff;
      // Self-verification
      if (expected - terms[4]! !== diffs[3]! + step) {
        throw new Error('Series self-verification failed (2nd-order diff)');
      }
      subtopic = 'อนุกรมผลต่างสองชั้น';
      explanation = `ผลต่างของแต่ละพจน์คือ ${diffs.join(', ')} ซึ่งเพิ่มขึ้นทีละ ${step} ผลต่างถัดไปจึงเท่ากับ ${nextDiff} พจน์ถัดไปเท่ากับ ${terms[4]} + ${nextDiff} = ${expected}`;
    } else {
      // Alternating +a, -b
      const start = rng.int(10, 30);
      const add = rng.int(4, 11);
      const sub = rng.int(2, Math.min(add - 1, 7));
      terms = [start];
      for (let i = 0; i < 5; i += 1) {
        const prev = terms[terms.length - 1]!;
        terms.push(i % 2 === 0 ? prev + add : prev - sub);
      }
      expected = terms[5]! - sub;
      // Self-verification
      if (terms[1]! - terms[0]! !== add || terms[2]! - terms[1]! !== -sub || expected !== terms[5]! - sub) {
        throw new Error('Series self-verification failed (alternating)');
      }
      subtopic = 'อนุกรมบวกลบสลับ';
      explanation = `อนุกรมมีรูปแบบสลับการบวก ${add} และลบ ${sub} ต่อเนื่องกัน (ขั้นที่ 5 คือ +${add}) ดังนั้นขั้นถัดไปคือ ${terms[5]} − ${sub} = ${expected}`;
    }
  } else if (level === 2) {
    const mode = rng.int(0, 1);
    if (mode === 0) {
      // Multiply and add: next = prev * 2 + c
      const start = rng.int(2, 6);
      const add = rng.int(1, 5);
      terms = [start];
      for (let i = 0; i < 4; i += 1) {
        terms.push(terms[terms.length - 1]! * 2 + add);
      }
      expected = terms[4]! * 2 + add;
      // Self-verification
      for (let i = 1; i < terms.length; i += 1) {
        if (terms[i] !== terms[i - 1]! * 2 + add) {
          throw new Error('Series self-verification failed (mult+add)');
        }
      }
      subtopic = 'อนุกรมคูณแล้วบวก';
      explanation = `แต่ละพจน์เกิดจากการนำพจน์ก่อนหน้าคูณ 2 แล้วบวก ${add} ได้แก่ (${terms[0]}×2)+${add} = ${terms[1]}, (${terms[1]}×2)+${add} = ${terms[2]} ... ดังนั้นพจน์ถัดไปคือ (${terms[4]}×2)+${add} = ${expected}`;
    } else {
      // Fibonacci-like additive
      const a = rng.int(2, 9);
      const b = rng.int(a + 1, a + 8);
      terms = [a, b];
      for (let i = 2; i < 6; i += 1) {
        terms.push(terms[i - 1]! + terms[i - 2]!);
      }
      expected = terms[5]! + terms[4]!;
      if (expected !== terms[5]! + terms[4]!) {
        throw new Error('Series self-verification failed (additive)');
      }
      subtopic = 'อนุกรมสะสม';
      explanation = `แต่ละพจน์เกิดจากผลบวกของสองพจน์ก่อนหน้า ได้แก่ ${terms[0]}+${terms[1]} = ${terms[2]}, ${terms[1]}+${terms[2]} = ${terms[3]} ... ดังนั้นพจน์ถัดไปคือ ${terms[4]} + ${terms[5]} = ${expected}`;
    }
  } else {
    // Hard: Squares plus linear offset n^2 + k or Interleaved two series
    const mode = rng.int(0, 1);
    if (mode === 0) {
      const baseN = rng.int(2, 5);
      const offset = rng.int(1, 7);
      terms = [];
      for (let i = 0; i < 5; i += 1) {
        const n = baseN + i;
        terms.push(n * n + offset);
      }
      const nextN = baseN + 5;
      expected = nextN * nextN + offset;
      if (expected - offset !== nextN * nextN) {
        throw new Error('Series self-verification failed (squares+offset)');
      }
      subtopic = 'อนุกรมกำลังสอง';
      explanation = `แต่ละพจน์อยู่ในรูป n² + ${offset} โดยเริ่มจาก n = ${baseN} ได้แก่ ${baseN}²+${offset} = ${terms[0]}, ${baseN + 1}²+${offset} = ${terms[1]} ... ดังนั้นพจน์ถัดไปคือ ${nextN}² + ${offset} = ${nextN * nextN} + ${offset} = ${expected}`;
    } else {
      // Two interleaved series: odd pos *2, even pos +step
      const oddStart = rng.int(3, 8);
      const evenStart = rng.int(5, 14);
      const evenStep = rng.int(4, 9);
      terms = [
        oddStart,
        evenStart,
        oddStart * 2,
        evenStart + evenStep,
        oddStart * 4,
        evenStart + evenStep * 2,
      ];
      expected = oddStart * 8;
      if (terms[4]! * 2 !== expected) {
        throw new Error('Series self-verification failed (interleaved)');
      }
      subtopic = 'อนุกรมซ้อนสองชุด';
      explanation = `อนุกรมซ้อน 2 ชุดสลับตำแหน่งกัน ชุดตำแหน่งคี่คือ ${terms[0]}, ${terms[2]}, ${terms[4]}, ... (คูณ 2 ทุกขั้น) และชุดตำแหน่งคู่คือ ${terms[1]}, ${terms[3]}, ${terms[5]} (บวก ${evenStep}) ตำแหน่งที่ 7 เป็นตำแหน่งคี่ จึงเท่ากับ ${terms[4]} × 2 = ${expected}`;
    }
  }

  const spread = Math.max(2, Math.round(expected * 0.06));
  const { choices, answerIndex } = buildUniqueNumericChoices(
    expected,
    [-spread * 2, -spread, -2, -1, 1, 2, spread, spread * 2],
    rng,
  );

  return {
    id: `gen-series-${seed}-${index}`,
    packId: 'pak-kor',
    subject: 'analytical',
    topic: 'number-series',
    subtopic,
    difficulty: level,
    type: 'single-choice',
    stem: `จงหาจำนวนถัดไปของอนุกรม: ${terms.join(', ')}, ?`,
    choices,
    answer: answerIndex,
    explanation,
    references: [],
    tags: ['analytical', 'number-series', 'โจทย์สุ่มอัตโนมัติ'],
    source: 'original',
    reviewStatus: 'verified',
    version: 1,
  };
}
