import type { DifficultyLevel, Question } from '@/packs/schema';
import { createRng } from './rng';

function buildUniqueChoices(
  correct: string,
  distractors: string[],
  rng: ReturnType<typeof createRng>,
): { choices: string[]; answerIndex: number } {
  const set = new Set<string>([correct]);
  for (const d of distractors) {
    if (set.size >= 4) break;
    if (d && d !== correct) set.add(d);
  }
  if (set.size !== 4) {
    throw new Error(`NumberSystems generator expected 4 unique choices, got ${set.size}`);
  }
  const shuffled = rng.shuffle(Array.from(set));
  const answerIndex = shuffled.indexOf(correct);
  return { choices: shuffled, answerIndex };
}

export function toPaddedBinary8(n: number): string {
  const bin = n.toString(2).padStart(8, '0');
  if (Number.parseInt(bin, 2) !== n) {
    throw new Error(`Binary round-trip failed for ${n}`);
  }
  return bin;
}

export function toPaddedBinary(n: number, width: number): string {
  const bin = n.toString(2).padStart(width, '0');
  if (Number.parseInt(bin, 2) !== n) {
    throw new Error(`Binary round-trip failed for ${n}`);
  }
  return bin;
}

export function toUpperHex(n: number): string {
  const hex = n.toString(16).toUpperCase();
  if (Number.parseInt(hex, 16) !== n) {
    throw new Error(`Hex round-trip failed for ${n}`);
  }
  return hex;
}

export function toOctal(n: number): string {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error(`toOctal requires a non-negative integer, got ${n}`);
  }
  const oct = n.toString(8);
  if (Number.parseInt(oct, 8) !== n) {
    throw new Error(`Octal round-trip failed for ${n}`);
  }
  return oct;
}

export function generateNumberSystemsQuestion(
  seed: number,
  index: number,
  difficulty?: DifficultyLevel,
): Question {
  const rng = createRng(`numsys-${seed}-${index}`);
  const level: DifficultyLevel = difficulty ?? (rng.pick([1, 2, 3]) as DifficultyLevel);

  if (level === 1) {
    const mode = rng.int(0, 3);
    if (mode === 0) {
      // Decimal -> Binary 8-bit
      const n = rng.int(45, 240);
      const bin = toPaddedBinary8(n);
      const distractors = [
        toPaddedBinary8(n ^ 0b00000100),
        toPaddedBinary8(n ^ 0b00010000),
        toPaddedBinary8(n ^ 0b00000010),
        toPaddedBinary8(n ^ 0b00001000),
      ];
      const { choices, answerIndex } = buildUniqueChoices(
        `${bin}₂`,
        distractors.map((d) => `${d}₂`),
        rng,
      );
      const activePowers: string[] = [];
      for (let b = 7; b >= 0; b -= 1) {
        if ((n >> b) & 1) activePowers.push(`${2 ** b}`);
      }
      return {
        id: `gen-numsys-${seed}-${index}`,
        packId: 'phase-b-computer-core',
        subject: 'cs-core',
        topic: 'hardware',
        subtopic: 'แปลงฐานสิบเป็นฐานสอง',
        taxonomyTag: 'hardware.number-systems',
        difficulty: 1,
        type: 'single-choice',
        stem: `เลขฐานสิบ \`${n}₁₀\` เมื่อแปลงเป็นเลขฐานสองขนาด 8 บิต มีค่าตรงกับข้อใด`,
        choices,
        answer: answerIndex,
        explanation: `แยก ${n} เป็นผลบวกของกำลังสอง (128, 64, 32, 16, 8, 4, 2, 1) ได้ ${activePowers.join(' + ')} = ${n} จึงใส่เลข 1 ในตำแหน่งบิตเหล่านั้นและ 0 ในตำแหน่งอื่น ได้ ${bin}₂`,
        references: [],
        tags: ['สุ่มอัตโนมัติ', 'เลขฐาน', 'ฐานสอง'],
        source: 'original',
        reviewStatus: 'verified',
        version: 1,
      };
    }

    if (mode === 1) {
      // Binary 8-bit -> Hexadecimal
      const n = rng.int(160, 250);
      const bin = toPaddedBinary8(n);
      const hex = toUpperHex(n);
      const hi = (n >> 4) & 0xf;
      const lo = n & 0xf;
      const distractors = [
        `${toUpperHex(((hi ^ 1) << 4) | lo)}₁₆`,
        `${toUpperHex((hi << 4) | (lo ^ 2))}₁₆`,
        `${toUpperHex((hi << 4) | (lo ^ 4))}₁₆`,
        `${toUpperHex((hi << 4) | (lo ^ 1))}₁₆`,
      ];
      const { choices, answerIndex } = buildUniqueChoices(`${hex}₁₆`, distractors, rng);
      return {
        id: `gen-numsys-${seed}-${index}`,
        packId: 'phase-b-computer-core',
        subject: 'cs-core',
        topic: 'hardware',
        subtopic: 'แปลงฐานสองเป็นฐานสิบหก',
        taxonomyTag: 'hardware.number-systems',
        difficulty: 1,
        type: 'single-choice',
        stem: `เลขฐานสอง \`${bin}₂\` มีค่าเท่ากับเลขฐานสิบหกในข้อใด`,
        choices,
        answer: answerIndex,
        explanation: `แบ่งเลขฐานสอง 8 บิตออกเป็น 2 กลุ่ม กลุ่มละ 4 บิต: กลุ่มหน้า \`${bin.slice(0, 4)}\` = ${hi} (${hi.toString(16).toUpperCase()}) และกลุ่มหลัง \`${bin.slice(4)}\` = ${lo} (${lo.toString(16).toUpperCase()}) รวมเป็น ${hex}₁₆ (มีค่าฐานสิบเท่ากับ ${n})`,
        references: [],
        tags: ['สุ่มอัตโนมัติ', 'เลขฐาน', 'ฐานสิบหก'],
        source: 'original',
        reviewStatus: 'verified',
        version: 1,
      };
    }

    if (mode === 2) {
      // Decimal -> Octal
      const n = rng.int(40, 250);
      const oct = toOctal(n);
      const distractors = [
        `${toOctal(n ^ 0o10)}₈`,
        `${toOctal(n ^ 0o01)}₈`,
        `${toOctal(n ^ 0o02)}₈`,
        `${toOctal(n ^ 0o04)}₈`,
      ];
      const { choices, answerIndex } = buildUniqueChoices(`${oct}₈`, distractors, rng);
      const q1 = Math.floor(n / 8);
      const r1 = n % 8;
      const q2 = Math.floor(q1 / 8);
      const r2 = q1 % 8;
      const steps =
        q2 > 0
          ? `${n} ÷ 8 = ${q1} เศษ ${r1}, ${q1} ÷ 8 = ${q2} เศษ ${r2}, ${q2} ÷ 8 = 0 เศษ ${q2}`
          : `${n} ÷ 8 = ${q1} เศษ ${r1}, ${q1} ÷ 8 = 0 เศษ ${q1}`;
      return {
        id: `gen-numsys-${seed}-${index}`,
        packId: 'phase-b-computer-core',
        subject: 'cs-core',
        topic: 'hardware',
        subtopic: 'แปลงฐานสิบเป็นฐานแปด',
        taxonomyTag: 'hardware.number-systems',
        difficulty: 1,
        type: 'single-choice',
        stem: `เลขฐานสิบ \`${n}₁₀\` เมื่อแปลงเป็นเลขฐานแปดมีค่าตรงกับข้อใด`,
        choices,
        answer: answerIndex,
        explanation: `นำ ${n} หารด้วย 8 ต่อเนื่องแล้วอ่านเศษจากล่างขึ้นบน: ${steps} จึงได้เลขฐานแปดเท่ากับ ${oct}₈`,
        references: [],
        tags: ['สุ่มอัตโนมัติ', 'เลขฐาน', 'ฐานแปด'],
        source: 'original',
        reviewStatus: 'verified',
        version: 1,
      };
    }

    // Binary 9-bit -> Octal (3-bit grouping)
    const n = rng.int(72, 500);
    const bin = toPaddedBinary(n, 9);
    const oct = toOctal(n);
    const g1 = bin.slice(0, 3);
    const g2 = bin.slice(3, 6);
    const g3 = bin.slice(6, 9);
    const distractors = [
      `${toOctal(n ^ 0o100)}₈`,
      `${toOctal(n ^ 0o010)}₈`,
      `${toOctal(n ^ 0o002)}₈`,
      `${toOctal(n ^ 0o001)}₈`,
    ];
    const { choices, answerIndex } = buildUniqueChoices(`${oct}₈`, distractors, rng);
    return {
      id: `gen-numsys-${seed}-${index}`,
      packId: 'phase-b-computer-core',
      subject: 'cs-core',
      topic: 'hardware',
      subtopic: 'แปลงฐานสองเป็นฐานแปด',
      taxonomyTag: 'hardware.number-systems',
      difficulty: 1,
      type: 'single-choice',
      stem: `เลขฐานสอง \`${bin}₂\` มีค่าเท่ากับเลขฐานแปดในข้อใด`,
      choices,
      answer: answerIndex,
      explanation: `แบ่งเลขฐานสองจากขวาไปซ้ายทีละ 3 บิต (เนื่องจาก 2³ = 8): \`${g1}\` = ${Number.parseInt(g1, 2)}, \`${g2}\` = ${Number.parseInt(g2, 2)}, \`${g3}\` = ${Number.parseInt(g3, 2)} รวมเป็น ${oct}₈ (มีค่าฐานสิบเท่ากับ ${n})`,
      references: [],
      tags: ['สุ่มอัตโนมัติ', 'เลขฐาน', 'ฐานสอง', 'ฐานแปด'],
      source: 'original',
      reviewStatus: 'verified',
      version: 1,
    };
  }

  if (level === 2) {
    const mode = rng.int(0, 3);
    if (mode === 0) {
      // Hexadecimal -> Decimal
      const n = rng.int(165, 405);
      const hex = toUpperHex(n);
      const correct = `${n}₁₀`;
      const distractors = [`${n + 16}₁₀`, `${n - 16}₁₀`, `${n + 6}₁₀`, `${n - 4}₁₀`];
      const { choices, answerIndex } = buildUniqueChoices(correct, distractors, rng);
      const digits = hex.split('');
      const terms = digits.map((ch, idx) => {
        const val = Number.parseInt(ch, 16);
        const pow = digits.length - 1 - idx;
        return `(${val} × 16^${pow})`;
      });
      return {
        id: `gen-numsys-${seed}-${index}`,
        packId: 'phase-b-computer-core',
        subject: 'cs-core',
        topic: 'hardware',
        subtopic: 'แปลงฐานสิบหกเป็นฐานสิบ',
        taxonomyTag: 'hardware.number-systems',
        difficulty: 2,
        type: 'single-choice',
        stem: `เลขฐานสิบหก \`${hex}₁₆\` มีค่าเท่ากับเลขฐานสิบในข้อใด`,
        choices,
        answer: answerIndex,
        explanation: `กระจายค่าประจำหลักของฐาน 16 (โดย A=10, B=11, C=12, D=13, E=14, F=15): ${terms.join(' + ')} = ${n}₁₀`,
        references: [],
        tags: ['สุ่มอัตโนมัติ', 'เลขฐาน', 'ฐานสิบหก'],
        source: 'original',
        reviewStatus: 'verified',
        version: 1,
      };
    }

    if (mode === 1) {
      // Data unit conversion: MiB -> KiB, GiB -> MiB, TiB -> GiB (IEC base 1024 vs SI trap)
      const unitPair = rng.pick([
        { from: 'GiB', fromFull: 'Gibibytes', to: 'MiB', toFull: 'Mebibytes', context: 'หน่วยความจำหลัก (RAM)' },
        { from: 'MiB', fromFull: 'Mebibytes', to: 'KiB', toFull: 'Kibibytes', context: 'บัฟเฟอร์ข้อมูล' },
        { from: 'TiB', fromFull: 'Tebibytes', to: 'GiB', toFull: 'Gibibytes', context: 'พื้นที่จัดเก็บดิสก์ของเซิร์ฟเวอร์' },
      ]);
      const baseVal = rng.pick([2, 4, 8, 16, 32]);
      const iecVal = baseVal * 1024;
      const siTrap = baseVal * 1000;
      const correct = `${iecVal.toLocaleString('th-TH')} ${unitPair.to}`;
      const distractors = [
        `${siTrap.toLocaleString('th-TH')} ${unitPair.to}`,
        `${(baseVal * 512).toLocaleString('th-TH')} ${unitPair.to}`,
        `${(baseVal * 2048).toLocaleString('th-TH')} ${unitPair.to}`,
      ];
      const { choices, answerIndex } = buildUniqueChoices(correct, distractors, rng);
      return {
        id: `gen-numsys-${seed}-${index}`,
        packId: 'phase-b-computer-core',
        subject: 'cs-core',
        topic: 'hardware',
        subtopic: 'หน่วยความจุข้อมูล (IEC ฐานสอง)',
        taxonomyTag: 'hardware.number-systems',
        difficulty: 2,
        type: 'single-choice',
        stem: `${unitPair.context}ขนาด ${baseVal} ${unitPair.from} (${unitPair.fromFull} ตามมาตรฐานฐานสอง IEC) มีขนาดเท่ากับกี่ ${unitPair.to} (${unitPair.toFull})`,
        choices,
        answer: answerIndex,
        explanation: `ตามมาตรฐานฐานสอง (IEC) 1 ${unitPair.from} = 1,024 ${unitPair.to} (ต่างจากหน่วยฐานสิบ SI ที่ใช้ตัวคูณ 1,000) ดังนั้น ${baseVal} ${unitPair.from} = ${baseVal} × 1,024 = ${iecVal.toLocaleString('th-TH')} ${unitPair.to}`,
        references: [],
        tags: ['สุ่มอัตโนมัติ', 'หน่วยวัดข้อมูล', unitPair.from, unitPair.to],
        source: 'original',
        reviewStatus: 'verified',
        version: 1,
      };
    }

    if (mode === 2) {
      // Octal -> Decimal
      const n = rng.int(65, 500);
      const oct = toOctal(n);
      const correct = `${n}₁₀`;
      const distractors = [`${n + 8}₁₀`, `${n - 8}₁₀`, `${n + 2}₁₀`, `${n - 2}₁₀`];
      const { choices, answerIndex } = buildUniqueChoices(correct, distractors, rng);
      const digits = oct.split('');
      const terms = digits.map((ch, idx) => {
        const val = Number.parseInt(ch, 8);
        const pow = digits.length - 1 - idx;
        return `(${val} × 8^${pow})`;
      });
      return {
        id: `gen-numsys-${seed}-${index}`,
        packId: 'phase-b-computer-core',
        subject: 'cs-core',
        topic: 'hardware',
        subtopic: 'แปลงฐานแปดเป็นฐานสิบ',
        taxonomyTag: 'hardware.number-systems',
        difficulty: 2,
        type: 'single-choice',
        stem: `เลขฐานแปด \`${oct}₈\` มีค่าเท่ากับเลขฐานสิบในข้อใด`,
        choices,
        answer: answerIndex,
        explanation: `กระจายค่าประจำหลักของฐาน 8 (64, 8, 1): ${terms.join(' + ')} = ${n}₁₀`,
        references: [],
        tags: ['สุ่มอัตโนมัติ', 'เลขฐาน', 'ฐานแปด'],
        source: 'original',
        reviewStatus: 'verified',
        version: 1,
      };
    }

    // Octal -> Hexadecimal via 3-bit / 4-bit binary regrouping
    const n = rng.int(70, 500);
    const oct = toOctal(n);
    const hex = toUpperHex(n);
    const bin9 = toPaddedBinary(n, 9);
    const distractors = [
      `${toUpperHex(n ^ 0x10)}₁₆`,
      `${toUpperHex(n ^ 0x01)}₁₆`,
      `${toUpperHex(n ^ 0x04)}₁₆`,
      `${toUpperHex(n ^ 0x02)}₁₆`,
    ];
    const { choices, answerIndex } = buildUniqueChoices(`${hex}₁₆`, distractors, rng);
    return {
      id: `gen-numsys-${seed}-${index}`,
      packId: 'phase-b-computer-core',
      subject: 'cs-core',
      topic: 'hardware',
      subtopic: 'แปลงฐานแปดเป็นฐานสิบหก',
      taxonomyTag: 'hardware.number-systems',
      difficulty: 2,
      type: 'single-choice',
      stem: `เลขฐานแปด \`${oct}₈\` เมื่อแปลงเป็นเลขฐานสิบหกมีค่าตรงกับข้อใด`,
      choices,
      answer: answerIndex,
      explanation: `แปลงเลขฐานแปดทีละหลักเป็นฐานสอง 3 บิตได้ \`${bin9}₂\` จากนั้นจัดกลุ่มใหม่จากขวาไปซ้ายทีละ 4 บิต (เติม 0 ด้านหน้าให้ครบ) ได้ค่าฐานสิบหกเท่ากับ ${hex}₁₆ (มีค่าฐานสิบเท่ากับ ${n})`,
      references: [],
      tags: ['สุ่มอัตโนมัติ', 'เลขฐาน', 'ฐานแปด', 'ฐานสิบหก'],
      source: 'original',
      reviewStatus: 'verified',
      version: 1,
    };
  }

  // Level 3: Transfer time (MB over Mbps — Byte vs bit trap!) OR 90-day Log storage sizing
  const mode = rng.int(0, 1);
  if (mode === 0) {
    const speedMbps = rng.pick([50, 100, 200, 250, 500]);
    const seconds = rng.pick([16, 20, 32, 40, 64, 80]);
    const fileSizeMB = (speedMbps * seconds) / 8; // guaranteed exact integer!
    if (Math.round((fileSizeMB * 8) / speedMbps) !== seconds) {
      throw new Error('Transfer time self-check failed');
    }

    const correct = `${seconds} วินาที`;
    const forgotTimes8 = Math.max(1, Math.round(fileSizeMB / speedMbps));
    const distractors = [
      `${forgotTimes8} วินาที`,
      `${seconds * 2} วินาที`,
      `${Math.max(2, Math.round(seconds / 2))} วินาที`,
      `${seconds + 10} วินาที`,
    ];
    const { choices, answerIndex } = buildUniqueChoices(correct, distractors, rng);
    return {
      id: `gen-numsys-${seed}-${index}`,
      packId: 'phase-b-computer-core',
      subject: 'cs-core',
      topic: 'hardware',
      subtopic: 'คำนวณเวลาส่งข้อมูล (Byte vs bit)',
      taxonomyTag: 'hardware.number-systems',
      difficulty: 3,
      type: 'single-choice',
      stem: `หน่วยงานต้องถ่ายโอนไฟล์สำรองฐานข้อมูลขนาด ${fileSizeMB.toLocaleString('th-TH')} MB (คิดแบบฐานสิบ 1 MB = 10⁶ Bytes) ผ่านสายสื่อสารความเร็วใช้งานจริง ${speedMbps} Mbps (10⁶ bits/วินาที) จะใช้เวลาส่งข้อมูลกี่วินาที`,
      choices,
      answer: answerIndex,
      explanation: `ต้องแปลงหน่วยจาก Megabytes (MB) เป็น Megabits (Mb) ก่อนโดยคูณ 8 (เพราะ 1 Byte = 8 bits): ${fileSizeMB.toLocaleString('th-TH')} × 8 = ${(fileSizeMB * 8).toLocaleString('th-TH')} Mb จากนั้นหารด้วยความเร็ว ${speedMbps} Mbps จะได้เวลา ${(fileSizeMB * 8).toLocaleString('th-TH')} ÷ ${speedMbps} = ${seconds} วินาที`,
      references: [],
      tags: ['สุ่มอัตโนมัติ', 'หน่วยวัดข้อมูล', 'แบนด์วิดท์'],
      source: 'original',
      reviewStatus: 'verified',
      version: 1,
    };
  }

  // 90-day Traffic Log storage sizing (tied to Computer Crime Act sec 26!)
  const gbPerDay = rng.pick([5, 10, 15, 20, 25, 40]);
  const totalGb = gbPerDay * 90;
  const totalTb = totalGb / 1000;
  const correct = `${totalTb.toFixed(2)} TB (${totalGb.toLocaleString('th-TH')} GB)`;
  const distractors = [
    `${((gbPerDay * 30) / 1000).toFixed(2)} TB (${(gbPerDay * 30).toLocaleString('th-TH')} GB)`,
    `${((gbPerDay * 60) / 1000).toFixed(2)} TB (${(gbPerDay * 60).toLocaleString('th-TH')} GB)`,
    `${((gbPerDay * 180) / 1000).toFixed(2)} TB (${(gbPerDay * 180).toLocaleString('th-TH')} GB)`,
  ];
  const { choices, answerIndex } = buildUniqueChoices(correct, distractors, rng);
  return {
    id: `gen-numsys-${seed}-${index}`,
    packId: 'phase-b-computer-core',
    subject: 'cs-core',
    topic: 'hardware',
    subtopic: 'ประเมินพื้นที่จัดเก็บ Log 90 วัน',
    taxonomyTag: 'hardware.number-systems',
    difficulty: 3,
    type: 'single-choice',
    stem: `เครื่องแม่ข่ายเก็บข้อมูลจราจรทางคอมพิวเตอร์ของหน่วยงานสร้างไฟล์ Log เฉลี่ยวันละ ${gbPerDay} GB หากต้องจัดเก็บย้อนหลังให้ครบตามเกณฑ์ขั้นต่ำ 90 วัน (คิด 1 TB = 1,000 GB) ต้องเตรียมพื้นที่เก็บข้อมูลอย่างน้อยเท่าใด`,
    choices,
    answer: answerIndex,
    explanation: `ปริมาณข้อมูลจราจร 90 วัน = ${gbPerDay} GB/วัน × 90 วัน = ${totalGb.toLocaleString('th-TH')} GB เมื่อแปลงเป็น Terabytes (หารด้วย 1,000) จะเท่ากับ ${totalTb.toFixed(2)} TB (ในทางปฏิบัติควรเผื่อพื้นที่เพิ่มอีก 20–30% สำหรับการเติบโตของทราฟฟิก)`,
    references: [],
    tags: ['สุ่มอัตโนมัติ', 'หน่วยวัดข้อมูล', 'Log 90 วัน'],
    source: 'original',
    reviewStatus: 'verified',
    version: 1,
  };
}
