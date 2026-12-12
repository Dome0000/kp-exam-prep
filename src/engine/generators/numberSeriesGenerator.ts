import type { DifficultyLevel, Question } from '@/packs/schema';
import { createRng } from './rng';

const PRIME_SEQUENCE = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29] as const;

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
    const mode = rng.int(0, 3);
    if (mode === 0) {
      // 2nd-order arithmetic difference (classic ก.พ. pattern)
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
      if (expected - terms[4]! !== diffs[3]! + step) {
        throw new Error('Series self-verification failed (2nd-order diff)');
      }
      subtopic = 'อนุกรมผลต่างสองชั้น';
      explanation = `ผลต่างของแต่ละพจน์คือ ${diffs.join(', ')} ซึ่งเพิ่มขึ้นทีละ ${step} ผลต่างถัดไปจึงเท่ากับ ${nextDiff} พจน์ถัดไปเท่ากับ ${terms[4]} + ${nextDiff} = ${expected}`;
    } else if (mode === 1) {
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
      if (
        terms[1]! - terms[0]! !== add ||
        terms[2]! - terms[1]! !== -sub ||
        expected !== terms[5]! - sub
      ) {
        throw new Error('Series self-verification failed (alternating)');
      }
      subtopic = 'อนุกรมบวกลบสลับ';
      explanation = `อนุกรมมีรูปแบบสลับการบวก ${add} และลบ ${sub} ต่อเนื่องกัน (ขั้นที่ 5 คือ +${add}) ดังนั้นขั้นถัดไปคือ ${terms[5]} − ${sub} = ${expected}`;
    } else if (mode === 2) {
      // Geometric / constant ratio
      const ratio = rng.pick([2, 3]);
      const start = ratio === 2 ? rng.int(3, 9) : rng.int(2, 5);
      terms = [start];
      for (let i = 0; i < 4; i += 1) {
        terms.push(terms[terms.length - 1]! * ratio);
      }
      expected = terms[4]! * ratio;
      for (let i = 1; i < terms.length; i += 1) {
        if (terms[i]! !== terms[i - 1]! * ratio) {
          throw new Error('Series self-verification failed (geometric)');
        }
      }
      if (expected !== terms[4]! * ratio) {
        throw new Error('Series self-verification failed (geometric expected)');
      }
      subtopic = 'อนุกรมเรขาคณิต';
      explanation = `อนุกรมนี้เป็นอนุกรมเรขาคณิตที่มีอัตราส่วนร่วมเท่ากับ ${ratio} (แต่ละพจน์คูณ ${ratio} จากพจน์ก่อนหน้า) ดังนั้นพจน์ถัดไปคือ ${terms[4]} × ${ratio} = ${expected}`;
    } else {
      // Decreasing 2nd-order difference
      const firstDiff = rng.int(3, 7);
      const step = rng.int(2, 4);
      const diffs = [
        firstDiff,
        firstDiff + step,
        firstDiff + step * 2,
        firstDiff + step * 3,
      ];
      const nextDiff = firstDiff + step * 4;
      const totalDrop = diffs.reduce((acc, v) => acc + v, 0) + nextDiff;
      const start = totalDrop + rng.int(12, 35);
      terms = [start];
      for (const d of diffs) {
        terms.push(terms[terms.length - 1]! - d);
      }
      expected = terms[4]! - nextDiff;
      if (expected <= 0 || terms[4]! - expected !== nextDiff) {
        throw new Error('Series self-verification failed (decreasing 2nd-order)');
      }
      subtopic = 'อนุกรมลดลง';
      explanation = `หาผลต่างระหว่างพจน์จะได้ ${diffs.map((d) => `−${d}`).join(', ')} ซึ่งค่าที่ลบออกเพิ่มขึ้นทีละ ${step} ดังนั้นขั้นถัดไปต้องลบด้วย ${nextDiff} จะได้ ${terms[4]} − ${nextDiff} = ${expected}`;
    }
  } else if (level === 2) {
    const mode = rng.int(0, 3);
    if (mode === 0) {
      // Multiply and add: next = prev * m + c
      const mult = rng.pick([2, 3]);
      const start = mult === 2 ? rng.int(2, 6) : rng.int(2, 4);
      const add = rng.int(1, 5);
      terms = [start];
      for (let i = 0; i < 4; i += 1) {
        terms.push(terms[terms.length - 1]! * mult + add);
      }
      expected = terms[4]! * mult + add;
      for (let i = 1; i < terms.length; i += 1) {
        if (terms[i] !== terms[i - 1]! * mult + add) {
          throw new Error('Series self-verification failed (mult+add)');
        }
      }
      subtopic = 'อนุกรมคูณแล้วบวก';
      explanation = `แต่ละพจน์เกิดจากการนำพจน์ก่อนหน้าคูณ ${mult} แล้วบวก ${add} ได้แก่ (${terms[0]}×${mult})+${add} = ${terms[1]}, (${terms[1]}×${mult})+${add} = ${terms[2]} ... ดังนั้นพจน์ถัดไปคือ (${terms[4]}×${mult})+${add} = ${expected}`;
    } else if (mode === 1) {
      // Fibonacci-like 2-term additive
      const a = rng.int(2, 9);
      const b = rng.int(a + 1, a + 8);
      terms = [a, b];
      for (let i = 2; i < 6; i += 1) {
        terms.push(terms[i - 1]! + terms[i - 2]!);
      }
      expected = terms[5]! + terms[4]!;
      for (let i = 2; i < terms.length; i += 1) {
        if (terms[i] !== terms[i - 1]! + terms[i - 2]!) {
          throw new Error('Series self-verification failed (additive)');
        }
      }
      subtopic = 'อนุกรมสะสมสองพจน์';
      explanation = `แต่ละพจน์เกิดจากผลบวกของสองพจน์ก่อนหน้า ได้แก่ ${terms[0]}+${terms[1]} = ${terms[2]}, ${terms[1]}+${terms[2]} = ${terms[3]} ... ดังนั้นพจน์ถัดไปคือ ${terms[4]} + ${terms[5]} = ${expected}`;
    } else if (mode === 2) {
      // Prime-number differences
      const offsetIdx = rng.int(0, 2);
      const start = rng.int(3, 18);
      const primeDiffs = PRIME_SEQUENCE.slice(offsetIdx, offsetIdx + 5);
      const nextPrime = PRIME_SEQUENCE[offsetIdx + 5]!;
      terms = [start];
      for (const p of primeDiffs) {
        terms.push(terms[terms.length - 1]! + p);
      }
      expected = terms[terms.length - 1]! + nextPrime;
      for (let i = 0; i < primeDiffs.length; i += 1) {
        if (terms[i + 1]! - terms[i]! !== primeDiffs[i]!) {
          throw new Error('Series self-verification failed (prime diffs)');
        }
      }
      subtopic = 'อนุกรมผลต่างจำนวนเฉพาะ';
      explanation = `ผลต่างของแต่ละพจน์คือ ${primeDiffs.map((p) => `+${p}`).join(', ')} ซึ่งเป็นชุดจำนวนเฉพาะเรียงตามลำดับ จำนวนเฉพาะถัดไปคือ ${nextPrime} ดังนั้นพจน์ถัดไปเท่ากับ ${terms[5]} + ${nextPrime} = ${expected}`;
    } else {
      // Square-number differences
      const baseN = rng.int(1, 3);
      const start = rng.int(2, 14);
      const sqDiffs: number[] = [];
      terms = [start];
      for (let i = 0; i < 5; i += 1) {
        const n = baseN + i;
        const sq = n * n;
        sqDiffs.push(sq);
        terms.push(terms[terms.length - 1]! + sq);
      }
      const nextN = baseN + 5;
      const nextSq = nextN * nextN;
      expected = terms[terms.length - 1]! + nextSq;
      if (expected - terms[5]! !== nextN * nextN) {
        throw new Error('Series self-verification failed (square diffs)');
      }
      subtopic = 'อนุกรมผลต่างกำลังสอง';
      explanation = `ผลต่างระหว่างพจน์คือ ${sqDiffs.map((d) => `+${d}`).join(', ')} ซึ่งเท่ากับ ${baseN}², ${baseN + 1}², ..., ${baseN + 4}² ดังนั้นผลต่างถัดไปคือ ${nextN}² = ${nextSq} จะได้พจน์ถัดไปเท่ากับ ${terms[5]} + ${nextSq} = ${expected}`;
    }
  } else {
    // Hard (level 3): 4 distinct advanced ก.พ. patterns
    const mode = rng.int(0, 3);
    if (mode === 0) {
      // Squares plus linear offset n^2 + k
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
    } else if (mode === 1) {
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
      if (terms[4]! * 2 !== expected || terms[3]! - terms[1]! !== evenStep) {
        throw new Error('Series self-verification failed (interleaved)');
      }
      subtopic = 'อนุกรมซ้อนสองชุด';
      explanation = `อนุกรมซ้อน 2 ชุดสลับตำแหน่งกัน ชุดตำแหน่งคี่คือ ${terms[0]}, ${terms[2]}, ${terms[4]}, ... (คูณ 2 ทุกขั้น) และชุดตำแหน่งคู่คือ ${terms[1]}, ${terms[3]}, ${terms[5]} (บวก ${evenStep}) ตำแหน่งที่ 7 เป็นตำแหน่งคี่ จึงเท่ากับ ${terms[4]} × 2 = ${expected}`;
    } else if (mode === 2) {
      // 3-term cumulative sum (Tribonacci)
      const a = rng.int(1, 4);
      const b = rng.int(2, 5);
      const c = rng.int(3, 6);
      terms = [a, b, c];
      for (let i = 3; i < 7; i += 1) {
        terms.push(terms[i - 1]! + terms[i - 2]! + terms[i - 3]!);
      }
      expected = terms[6]! + terms[5]! + terms[4]!;
      for (let i = 3; i < terms.length; i += 1) {
        if (terms[i] !== terms[i - 1]! + terms[i - 2]! + terms[i - 3]!) {
          throw new Error('Series self-verification failed (3-term sum)');
        }
      }
      subtopic = 'อนุกรมสะสมสามพจน์';
      explanation = `แต่ละพจน์ตั้งแต่พจน์ที่ 4 เป็นต้นไปเกิดจากผลบวกของสามพจน์ก่อนหน้า ได้แก่ ${terms[0]}+${terms[1]}+${terms[2]} = ${terms[3]}, ${terms[1]}+${terms[2]}+${terms[3]} = ${terms[4]} ... ดังนั้นพจน์ถัดไปคือ ${terms[4]} + ${terms[5]} + ${terms[6]} = ${expected}`;
    } else {
      // Increasing multiplier + constant: a_k = a_{k-1} * k + c
      const start = rng.int(2, 5);
      const add = rng.int(1, 3);
      terms = [start];
      for (let step = 1; step <= 4; step += 1) {
        terms.push(terms[terms.length - 1]! * step + add);
      }
      expected = terms[4]! * 5 + add;
      for (let step = 1; step <= 4; step += 1) {
        if (terms[step] !== terms[step - 1]! * step + add) {
          throw new Error('Series self-verification failed (increasing multiplier)');
        }
      }
      subtopic = 'อนุกรมตัวคูณเพิ่ม';
      explanation = `แต่ละพจน์เกิดจากการนำพจน์ก่อนหน้าคูณด้วยจำนวนนับที่เพิ่มขึ้นทีละ 1 แล้วบวก ${add} ได้แก่ (${terms[0]}×1)+${add} = ${terms[1]}, (${terms[1]}×2)+${add} = ${terms[2]}, (${terms[2]}×3)+${add} = ${terms[3]}, (${terms[3]}×4)+${add} = ${terms[4]} ดังนั้นพจน์ถัดไปคือ (${terms[4]}×5)+${add} = ${expected}`;
    }
  }

  if (!Number.isInteger(expected) || expected <= 0) {
    throw new Error(`Generated invalid series answer: ${expected}`);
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
