import type { DifficultyLevel, Question } from '@/packs/schema';
import { createRng } from './rng';

export function ipv4ToInt(octets: [number, number, number, number]): number {
  return (
    (((octets[0] & 0xff) << 24) |
      ((octets[1] & 0xff) << 16) |
      ((octets[2] & 0xff) << 8) |
      (octets[3] & 0xff)) >>>
    0
  );
}

export function intToIpv4(value: number): string {
  const unsigned = value >>> 0;
  return [
    (unsigned >>> 24) & 0xff,
    (unsigned >>> 16) & 0xff,
    (unsigned >>> 8) & 0xff,
    unsigned & 0xff,
  ].join('.');
}

export function prefixToMaskInt(prefix: number): number {
  if (prefix <= 0) return 0;
  if (prefix >= 32) return 0xffffffff >>> 0;
  return (0xffffffff << (32 - prefix)) >>> 0;
}

export interface SubnetInfo {
  ipInt: number;
  prefix: number;
  maskInt: number;
  networkInt: number;
  broadcastInt: number;
  totalAddresses: number;
  usableHosts: number;
  firstHostInt: number;
  lastHostInt: number;
}

export function computeSubnetInfo(
  octets: [number, number, number, number],
  prefix: number,
): SubnetInfo {
  const ipInt = ipv4ToInt(octets);
  const maskInt = prefixToMaskInt(prefix);
  const networkInt = (ipInt & maskInt) >>> 0;
  const hostMask = (~maskInt) >>> 0;
  const broadcastInt = (networkInt | hostMask) >>> 0;
  const totalAddresses = 2 ** (32 - prefix);
  const usableHosts = prefix >= 31 ? 0 : totalAddresses - 2;
  const firstHostInt = prefix >= 31 ? networkInt : (networkInt + 1) >>> 0;
  const lastHostInt = prefix >= 31 ? broadcastInt : (broadcastInt - 1) >>> 0;

  // Self-verification invariants
  if (((networkInt & maskInt) >>> 0) !== networkInt) {
    throw new Error('Subnet invariant failed: networkInt & maskInt !== networkInt');
  }
  if (broadcastInt - networkInt + 1 !== totalAddresses) {
    throw new Error('Subnet invariant failed: address span mismatch');
  }
  if (prefix <= 30 && lastHostInt - firstHostInt + 1 !== usableHosts) {
    throw new Error('Subnet invariant failed: usable host range mismatch');
  }

  return {
    ipInt,
    prefix,
    maskInt,
    networkInt,
    broadcastInt,
    totalAddresses,
    usableHosts,
    firstHostInt,
    lastHostInt,
  };
}

function buildUniqueStringChoices(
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
    throw new Error(`Expected 4 unique choices, got ${set.size}`);
  }
  const shuffled = rng.shuffle(Array.from(set));
  const answerIndex = shuffled.indexOf(correct);
  if (answerIndex < 0) {
    throw new Error('Correct choice missing after shuffle');
  }
  return { choices: shuffled, answerIndex };
}

export function generateSubnettingQuestion(
  seed: number,
  index: number,
  difficulty?: DifficultyLevel,
): Question {
  const rng = createRng(`subnet-${seed}-${index}`);
  const level: DifficultyLevel = difficulty ?? (rng.pick([1, 2, 3]) as DifficultyLevel);

  const privateBase = rng.pick<[number, number]>([
    [192, 168],
    [172, rng.int(16, 31)],
    [10, rng.int(1, 250)],
  ]);

  if (level === 1) {
    const mode = rng.int(0, 1);
    if (mode === 0) {
      // CIDR -> Dotted-decimal Subnet Mask
      const prefix = rng.pick([24, 25, 26, 27, 28, 29, 30]);
      const maskStr = intToIpv4(prefixToMaskInt(prefix));
      const candidatePrefixes = rng
        .shuffle([24, 25, 26, 27, 28, 29, 30].filter((p) => p !== prefix))
        .slice(0, 3);
      const { choices, answerIndex } = buildUniqueStringChoices(
        maskStr,
        candidatePrefixes.map((p) => intToIpv4(prefixToMaskInt(p))),
        rng,
      );
      const hostBits = 32 - prefix;
      const blockSize = 2 ** hostBits;
      return {
        id: `gen-subnet-${seed}-${index}`,
        packId: 'phase-b-computer-core',
        subject: 'cs-core',
        topic: 'network',
        subtopic: 'CIDR และ Subnet Mask',
        taxonomyTag: 'network.ip-subnetting',
        difficulty: 1,
        type: 'single-choice',
        stem: `ค่า Prefix แบบ CIDR \`/${prefix}\` มีค่า Subnet Mask ในรูปแบบเลขฐานสิบคั่นด้วยจุด (Dotted-Decimal) ตรงกับข้อใด`,
        choices,
        answer: answerIndex,
        explanation: `Prefix /${prefix} เหลือบิตส่วน Host เท่ากับ 32 - ${prefix} = ${hostBits} บิต ทำให้ขนาดบล็อก (Block Size) ในอ็อกเท็ตสุดท้ายคือ 2^${hostBits} = ${blockSize} ค่าอ็อกเท็ตสุดท้ายของ Subnet Mask จึงเท่ากับ 256 - ${blockSize} = ${256 - blockSize} ได้ Subnet Mask เป็น ${maskStr}`,
        references: [],
        tags: ['สุ่มอัตโนมัติ', 'Subnetting', 'CIDR'],
        source: 'original',
        reviewStatus: 'verified',
        version: 1,
      };
    }

    // Usable hosts from CIDR
    const prefix = rng.pick([24, 25, 26, 27, 28, 29, 30]);
    const info = computeSubnetInfo([privateBase[0], privateBase[1], rng.int(1, 200), 0], prefix);
    const correct = `${info.usableHosts.toLocaleString('th-TH')} หมายเลข`;
    const distractors = [
      `${info.totalAddresses.toLocaleString('th-TH')} หมายเลข`,
      `${Math.max(1, info.usableHosts - 2).toLocaleString('th-TH')} หมายเลข`,
      `${(info.totalAddresses * 2 - 2).toLocaleString('th-TH')} หมายเลข`,
      `${Math.max(2, Math.floor(info.totalAddresses / 2) - 2).toLocaleString('th-TH')} หมายเลข`,
    ];
    const { choices, answerIndex } = buildUniqueStringChoices(correct, distractors, rng);
    const hostBits = 32 - prefix;
    return {
      id: `gen-subnet-${seed}-${index}`,
      packId: 'phase-b-computer-core',
      subject: 'cs-core',
      topic: 'network',
      subtopic: 'จำนวน Usable Hosts',
      taxonomyTag: 'network.ip-subnetting',
      difficulty: 1,
      type: 'single-choice',
      stem: `ซับเน็ต \`${intToIpv4(info.networkInt)}/${prefix}\` (Subnet Mask \`${intToIpv4(info.maskInt)}\`) สามารถกำหนดหมายเลข IP ให้เครื่องลูกข่ายใช้งานได้จริง (Usable Hosts) สูงสุดกี่หมายเลข`,
      choices,
      answer: answerIndex,
      explanation: `Prefix /${prefix} มีบิตส่วน Host เท่ากับ 32 - ${prefix} = ${hostBits} บิต มีหมายเลข IP ทั้งหมด 2^${hostBits} = ${info.totalAddresses} หมายเลข เมื่อหัก Network ID และ Broadcast Address ออก 2 หมายเลข จึงเหลือ Usable Hosts = ${info.totalAddresses} - 2 = ${info.usableHosts} หมายเลข`,
      references: [],
      tags: ['สุ่มอัตโนมัติ', 'Subnetting', 'Usable Hosts'],
      source: 'original',
      reviewStatus: 'verified',
      version: 1,
    };
  }

  if (level === 2) {
    const mode = rng.int(0, 3);
    const prefix = rng.pick([25, 26, 27, 28, 29]);
    const third = rng.int(1, 220);
    const blockSize = 2 ** (32 - prefix);
    const blockIndex = rng.int(0, Math.floor(256 / blockSize) - 1);
    const offset = rng.int(1, blockSize - 2);
    const fourth = blockIndex * blockSize + offset;
    const octets: [number, number, number, number] = [privateBase[0], privateBase[1], third, fourth];
    const info = computeSubnetInfo(octets, prefix);

    if (mode === 0) {
      // Network ID & Broadcast Address
      const correct = `Network: ${intToIpv4(info.networkInt)} | Broadcast: ${intToIpv4(info.broadcastInt)}`;
      const prevNet = (info.networkInt - blockSize) >>> 0;
      const nextNet = (info.networkInt + blockSize) >>> 0;
      const wrongMaskInfo = computeSubnetInfo(octets, prefix === 25 ? 26 : prefix - 1);

      const distractors = [
        `Network: ${intToIpv4(info.networkInt)} | Broadcast: ${intToIpv4((info.broadcastInt - 1) >>> 0)}`,
        `Network: ${intToIpv4(wrongMaskInfo.networkInt)} | Broadcast: ${intToIpv4(wrongMaskInfo.broadcastInt)}`,
        blockIndex > 0
          ? `Network: ${intToIpv4(prevNet)} | Broadcast: ${intToIpv4((prevNet + blockSize - 1) >>> 0)}`
          : `Network: ${intToIpv4(nextNet)} | Broadcast: ${intToIpv4((nextNet + blockSize - 1) >>> 0)}`,
        `Network: ${intToIpv4((info.networkInt + 1) >>> 0)} | Broadcast: ${intToIpv4(info.broadcastInt)}`,
      ];
      const { choices, answerIndex } = buildUniqueStringChoices(correct, distractors, rng);
      return {
        id: `gen-subnet-${seed}-${index}`,
        packId: 'phase-b-computer-core',
        subject: 'cs-core',
        topic: 'network',
        subtopic: 'Network ID และ Broadcast',
        taxonomyTag: 'network.ip-subnetting',
        difficulty: 2,
        type: 'single-choice',
        stem: `กำหนดหมายเลข IP ของเครื่องลูกข่ายคือ \`${intToIpv4(info.ipInt)}/${prefix}\` หมายเลข Network ID และ Broadcast Address ของซับเน็ตนี้คือข้อใด`,
        choices,
        answer: answerIndex,
        explanation: `/${prefix} มีขนาดบล็อก (Block Size) = 2^(32 - ${prefix}) = ${blockSize} ในอ็อกเท็ตที่ 4 ช่วงซับเน็ตที่ครอบคลุมหมายเลข ${fourth} คือ ${blockIndex * blockSize} ถึง ${blockIndex * blockSize + blockSize - 1} ดังนั้น Network ID คือ ${intToIpv4(info.networkInt)} และ Broadcast Address คือ ${intToIpv4(info.broadcastInt)}`,
        references: [],
        tags: ['สุ่มอัตโนมัติ', 'Subnetting', 'Network ID', 'Broadcast'],
        source: 'original',
        reviewStatus: 'verified',
        version: 1,
      };
    }

    if (mode === 1) {
      // Minimum CIDR prefix for N hosts (VLSM sizing) with boundary-safe distractors [22..30]
      const targetHosts = rng.pick([2, 10, 12, 20, 25, 45, 55, 100, 120, 200, 300, 600]);
      let bestPrefix = 30;
      for (let p = 30; p >= 22; p -= 1) {
        if (2 ** (32 - p) - 2 >= targetHosts) {
          bestPrefix = p;
          break;
        }
      }
      const bestInfo = computeSubnetInfo([192, 168, 1, 0], bestPrefix);
      const correct = `/${bestPrefix} (Mask ${intToIpv4(bestInfo.maskInt)} — รองรับ ${bestInfo.usableHosts} เครื่อง)`;

      const altPrefixSet = new Set<number>();
      for (const p of [
        bestPrefix - 1,
        bestPrefix + 1,
        bestPrefix - 2,
        bestPrefix + 2,
        bestPrefix - 3,
        bestPrefix + 3,
        22,
        23,
        24,
        25,
        26,
        27,
        28,
        29,
        30,
      ]) {
        if (p >= 22 && p <= 30 && p !== bestPrefix) {
          altPrefixSet.add(p);
        }
        if (altPrefixSet.size >= 4) break;
      }

      const distractors = Array.from(altPrefixSet).map((p) => {
        const alt = computeSubnetInfo([192, 168, 1, 0], p);
        return `/${p} (Mask ${intToIpv4(alt.maskInt)} — รองรับ ${alt.usableHosts} เครื่อง)`;
      });
      const { choices, answerIndex } = buildUniqueStringChoices(correct, distractors, rng);
      return {
        id: `gen-subnet-${seed}-${index}`,
        packId: 'phase-b-computer-core',
        subject: 'cs-core',
        topic: 'network',
        subtopic: 'การออกแบบซับเน็ต (VLSM)',
        taxonomyTag: 'network.ip-subnetting',
        difficulty: 2,
        type: 'single-choice',
        stem: `หน่วยงานต้องการแบ่งซับเน็ตแบบประหยัดหมายเลข IP มากที่สุด (VLSM) ให้ฝ่ายปฏิบัติการที่มีเครื่องคอมพิวเตอร์จำนวน ${targetHosts} เครื่อง ควรเลือกใช้ Prefix ใด`,
        choices,
        answer: answerIndex,
        explanation: `ต้องการจำนวน Usable Hosts อย่างน้อย ${targetHosts} เครื่อง (หาค่า h น้อยที่สุดที่ 2^h - 2 ≥ ${targetHosts}) จะได้ h = ${32 - bestPrefix} บิต (รองรับได้ 2^${32 - bestPrefix} - 2 = ${bestInfo.usableHosts} เครื่อง) ดังนั้น Prefix ที่เหมาะสมและประหยัด IP ที่สุดคือ 32 - ${32 - bestPrefix} = /${bestPrefix} (Subnet Mask ${intToIpv4(bestInfo.maskInt)})`,
        references: [],
        tags: ['สุ่มอัตโนมัติ', 'Subnetting', 'VLSM'],
        source: 'original',
        reviewStatus: 'verified',
        version: 1,
      };
    }

    if (mode === 2) {
      // Subnet count when splitting a /24 network into /25../29
      const borrowedBits = prefix - 24;
      const subnetCount = 2 ** borrowedBits;
      const baseNet = computeSubnetInfo([192, 168, third, 0], 24);
      const subInfo = computeSubnetInfo([192, 168, third, 0], prefix);

      const correct = `${subnetCount} ซับเน็ต (ซับเน็ตละ ${subInfo.usableHosts} Usable Hosts)`;
      const wrongSubnetCountA = subnetCount * 2;
      const wrongSubnetCountB = subnetCount === 2 ? 8 : Math.floor(subnetCount / 2);
      const distractors = [
        `${subnetCount} ซับเน็ต (ซับเน็ตละ ${subInfo.totalAddresses} Usable Hosts)`,
        `${wrongSubnetCountA} ซับเน็ต (ซับเน็ตละ ${Math.max(2, Math.floor(subInfo.totalAddresses / 2) - 2)} Usable Hosts)`,
        `${wrongSubnetCountB} ซับเน็ต (ซับเน็ตละ ${subInfo.usableHosts} Usable Hosts)`,
        `${borrowedBits * 2} ซับเน็ต (ซับเน็ตละ ${subInfo.usableHosts} Usable Hosts)`,
      ];
      const { choices, answerIndex } = buildUniqueStringChoices(correct, distractors, rng);
      return {
        id: `gen-subnet-${seed}-${index}`,
        packId: 'phase-b-computer-core',
        subject: 'cs-core',
        topic: 'network',
        subtopic: 'จำนวนซับเน็ตย่อย',
        taxonomyTag: 'network.ip-subnetting',
        difficulty: 2,
        type: 'single-choice',
        stem: `หากนำเครือข่าย \`${intToIpv4(baseNet.networkInt)}/24\` มาแบ่งย่อยด้วย Prefix \`/${prefix}\` (Subnet Mask \`${intToIpv4(subInfo.maskInt)}\`) จะแบ่งได้กี่ซับเน็ต และแต่ละซับเน็ตมี Usable Hosts กี่หมายเลข`,
        choices,
        answer: answerIndex,
        explanation: `การแบ่งจาก /24 เป็น /${prefix} ต้องยืมบิตส่วน Host มาทำ Subnet จำนวน ${prefix} - 24 = ${borrowedBits} บิต จึงได้จำนวนซับเน็ต = 2^${borrowedBits} = ${subnetCount} ซับเน็ต และเหลือบิตส่วน Host เท่ากับ 32 - ${prefix} = ${32 - prefix} บิต จึงมี Usable Hosts = 2^${32 - prefix} - 2 = ${subInfo.usableHosts} หมายเลขต่อซับเน็ต`,
        references: [],
        tags: ['สุ่มอัตโนมัติ', 'Subnetting', 'จำนวนซับเน็ต'],
        source: 'original',
        reviewStatus: 'verified',
        version: 1,
      };
    }

    // Mode 3: First / Last Usable Host for /25–/29
    const correct = `${intToIpv4(info.firstHostInt)} – ${intToIpv4(info.lastHostInt)}`;
    const distractors = [
      `${intToIpv4(info.networkInt)} – ${intToIpv4(info.broadcastInt)}`,
      `${intToIpv4(info.networkInt)} – ${intToIpv4(info.lastHostInt)}`,
      `${intToIpv4(info.firstHostInt)} – ${intToIpv4(info.broadcastInt)}`,
    ];
    const { choices, answerIndex } = buildUniqueStringChoices(correct, distractors, rng);
    return {
      id: `gen-subnet-${seed}-${index}`,
      packId: 'phase-b-computer-core',
      subject: 'cs-core',
      topic: 'network',
      subtopic: 'Host แรกและ Host สุดท้าย',
      taxonomyTag: 'network.ip-subnetting',
      difficulty: 2,
      type: 'single-choice',
      stem: `กำหนดหมายเลข IP \`${intToIpv4(info.ipInt)}/${prefix}\` (Subnet Mask \`${intToIpv4(info.maskInt)}\`) ช่วงหมายเลข IP แรกถึง IP สุดท้ายที่สามารถกำหนดให้เครื่องลูกข่ายใช้งานได้จริง (First–Last Usable Host) คือข้อใด`,
      choices,
      answer: answerIndex,
      explanation: `ซับเน็ตนี้มี Network ID คือ ${intToIpv4(info.networkInt)} และ Broadcast Address คือ ${intToIpv4(info.broadcastInt)} (ขนาดบล็อก ${blockSize}) เมื่อหักหมายเลขแรกและหมายเลขสุดท้ายของบล็อกออก จะได้ช่วงที่ใช้งานได้จริงคือ ${correct}`,
      references: [],
      tags: ['สุ่มอัตโนมัติ', 'Subnetting', 'Usable Range'],
      source: 'original',
      reviewStatus: 'verified',
      version: 1,
    };
  }

  // Level 3: Supernetting (/21-/23) OR Same-Subnet Membership
  const mode = rng.int(0, 1);
  if (mode === 0) {
    const prefix = rng.pick([22, 23, 21]);
    const thirdBlock = 2 ** (24 - prefix);
    const blockIdx = rng.int(1, Math.floor(200 / thirdBlock));
    const third = blockIdx * thirdBlock + rng.int(0, thirdBlock - 1);
    const fourth = rng.int(10, 240);
    const octets: [number, number, number, number] = [172, rng.int(16, 31), third, fourth];
    const info = computeSubnetInfo(octets, prefix);

    const correct = `${intToIpv4(info.firstHostInt)} – ${intToIpv4(info.lastHostInt)}`;
    const wrong24 = computeSubnetInfo(octets, 24);
    const wrongAdjacent = computeSubnetInfo([octets[0], octets[1], (blockIdx + 1) * thirdBlock, 1], prefix);
    const distractors = [
      `${intToIpv4(info.networkInt)} – ${intToIpv4(info.broadcastInt)}`,
      `${intToIpv4(wrong24.firstHostInt)} – ${intToIpv4(wrong24.lastHostInt)}`,
      `${intToIpv4(wrongAdjacent.firstHostInt)} – ${intToIpv4(wrongAdjacent.lastHostInt)}`,
      `${intToIpv4(info.firstHostInt)} – ${intToIpv4(info.broadcastInt)}`,
    ];
    const { choices, answerIndex } = buildUniqueStringChoices(correct, distractors, rng);
    return {
      id: `gen-subnet-${seed}-${index}`,
      packId: 'phase-b-computer-core',
      subject: 'cs-core',
      topic: 'network',
      subtopic: 'ซับเน็ตข้ามอ็อกเท็ต (CIDR /21–/23)',
      taxonomyTag: 'network.ip-subnetting',
      difficulty: 3,
      type: 'single-choice',
      stem: `เครือข่ายขนาดกลางได้รับหมายเลข \`${intToIpv4(info.ipInt)}/${prefix}\` (Subnet Mask \`${intToIpv4(info.maskInt)}\`) ช่วงหมายเลข IP แรกถึง IP สุดท้ายที่ใช้งานได้จริง (Usable Host Range) คือข้อใด`,
      choices,
      answer: answerIndex,
      explanation: `Prefix /${prefix} มีขนาดบล็อกในอ็อกเท็ตที่ 3 เท่ากับ 2^(24 - ${prefix}) = ${thirdBlock} อ็อกเท็ตที่ 3 ค่า ${third} ตกในช่วง ${blockIdx * thirdBlock} ถึง ${blockIdx * thirdBlock + thirdBlock - 1} ดังนั้น Network ID คือ ${intToIpv4(info.networkInt)} และ Broadcast คือ ${intToIpv4(info.broadcastInt)} ช่วง Usable Host Range (บวก 1 จาก Network ID ถึงลบ 1 จาก Broadcast) จึงเป็น ${correct}`,
      references: [],
      tags: ['สุ่มอัตโนมัติ', 'Subnetting', 'CIDR', 'Usable Range'],
      source: 'original',
      reviewStatus: 'verified',
      version: 1,
    };
  }

  // Level 3 Mode 1: Same-Subnet Membership check
  const prefix = rng.pick([26, 27, 28]);
  const blockSize = 2 ** (32 - prefix);
  const numBlocks = 256 / blockSize;
  const third = rng.int(1, 220);
  const blockIndex = rng.int(0, numBlocks - 1);
  const offsetA = rng.int(1, blockSize - 2);
  let offsetB = rng.int(1, blockSize - 2);
  if (offsetB === offsetA) {
    offsetB = offsetA + 1 <= blockSize - 2 ? offsetA + 1 : offsetA - 1;
  }

  const targetOctets: [number, number, number, number] = [
    privateBase[0],
    privateBase[1],
    third,
    blockIndex * blockSize + offsetA,
  ];
  const sameOctets: [number, number, number, number] = [
    privateBase[0],
    privateBase[1],
    third,
    blockIndex * blockSize + offsetB,
  ];

  const targetInfo = computeSubnetInfo(targetOctets, prefix);
  const sameInfo = computeSubnetInfo(sameOctets, prefix);
  if (sameInfo.networkInt !== targetInfo.networkInt) {
    throw new Error('Same-subnet self-verification failed');
  }

  const targetIp = intToIpv4(targetInfo.ipInt);
  const correctIp = intToIpv4(sameInfo.ipInt);

  const otherBlocks = [
    (blockIndex + 1) % numBlocks,
    (blockIndex + 2) % numBlocks,
    (blockIndex + numBlocks - 1) % numBlocks,
  ];
  const distractors: string[] = [];
  for (const ob of otherBlocks) {
    const dFourth = ob * blockSize + rng.int(1, blockSize - 2);
    const dOctets: [number, number, number, number] = [privateBase[0], privateBase[1], third, dFourth];
    const dInfo = computeSubnetInfo(dOctets, prefix);
    if (dInfo.networkInt === targetInfo.networkInt) {
      throw new Error('Distractor unexpectedly matched target subnet');
    }
    distractors.push(intToIpv4(dInfo.ipInt));
  }

  const { choices, answerIndex } = buildUniqueStringChoices(correctIp, distractors, rng);
  return {
    id: `gen-subnet-${seed}-${index}`,
    packId: 'phase-b-computer-core',
    subject: 'cs-core',
    topic: 'network',
    subtopic: 'ตรวจสอบ IP ในซับเน็ตเดียวกัน',
    taxonomyTag: 'network.ip-subnetting',
    difficulty: 3,
    type: 'single-choice',
    stem: `เครื่องแม่ข่ายมีหมายเลข IP คือ \`${targetIp}/${prefix}\` (Subnet Mask \`${intToIpv4(targetInfo.maskInt)}\`) หมายเลข IP ในข้อใดอยู่ในซับเน็ตเดียวกันกับเครื่องแม่ข่ายนี้`,
    choices,
    answer: answerIndex,
    explanation: `Prefix /${prefix} มีขนาดบล็อกเท่ากับ ${blockSize} สำหรับ ${targetIp} มี Network ID คือ ${intToIpv4(targetInfo.networkInt)} และ Broadcast Address คือ ${intToIpv4(targetInfo.broadcastInt)} (ช่วง Host ที่ใช้งานได้คือ ${intToIpv4(targetInfo.firstHostInt)} – ${intToIpv4(targetInfo.lastHostInt)}) หมายเลข ${correctIp} อยู่ในช่วงบล็อกเดียวกัน ส่วนตัวเลือกอื่นอยู่นอกช่วงบล็อกนี้`,
    references: [],
    tags: ['สุ่มอัตโนมัติ', 'Subnetting', 'Same Subnet'],
    source: 'original',
    reviewStatus: 'verified',
    version: 1,
  };
}
