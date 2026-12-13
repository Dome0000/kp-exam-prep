import type { DifficultyLevel, Question } from '@/packs/schema';
import { createRng } from './rng';

export interface StaffRow {
  emp_id: number;
  full_name: string;
  dept_id: number;
  salary: number;
  years_service: number;
  bonus?: number | null;
}

export interface DeptRow {
  dept_id: number;
  dept_name: string;
}

const THAI_NAMES = [
  'สมชาย',
  'สุภาวดี',
  'กิตติพงศ์',
  'นภาพร',
  'ธนวัฒน์',
  'พิมพ์ชนก',
  'วรพล',
  'กัญญา',
];

const DEPT_NAMES = ['กองเทคโนโลยีสารสนเทศ', 'กองแผนงาน', 'กองคลัง', 'กองบริหารทรัพยากรบุคคล'];

function renderMarkdownTable(headers: string[], rows: (string | number)[][]): string {
  const headerLine = `| ${headers.join(' | ')} |`;
  const divider = `| ${headers.map(() => '---').join(' | ')} |`;
  const body = rows.map((r) => `| ${r.join(' | ')} |`).join('\n');
  return `${headerLine}\n${divider}\n${body}`;
}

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
    throw new Error(`SQL generator expected 4 unique choices, got ${set.size}`);
  }
  const shuffled = rng.shuffle(Array.from(set));
  const answerIndex = shuffled.indexOf(correct);
  return { choices: shuffled, answerIndex };
}

/**
 * Pure mini relational evaluator helpers for self-verifying SQL questions.
 */
export function evaluateWhereCount(rows: StaffRow[], predicate: (r: StaffRow) => boolean): number {
  return rows.filter(predicate).length;
}

export function evaluateAvgSalary(rows: StaffRow[]): number {
  if (rows.length === 0) return 0;
  const total = rows.reduce((sum, r) => sum + r.salary, 0);
  return total / rows.length;
}

export function evaluateAvgFilterCount(
  rows: StaffRow[],
  predicate: (r: StaffRow, avgSalary: number) => boolean,
): number {
  const avg = evaluateAvgSalary(rows);
  return rows.filter((r) => predicate(r, avg)).length;
}

export function evaluateIsNullCount(rows: StaffRow[], field: 'bonus' = 'bonus'): number {
  return rows.filter((r) => r[field] == null).length;
}

export function evaluateSubqueryAboveAvg(rows: StaffRow[]): StaffRow[] {
  const avg = evaluateAvgSalary(rows);
  return rows.filter((r) => r.salary > avg);
}

export function evaluateGroupByDeptSum(
  staff: StaffRow[],
  depts: DeptRow[],
): { dept_id: number; dept_name: string; emp_count: number; total_salary: number }[] {
  const map = new Map<number, { emp_count: number; total_salary: number }>();
  for (const s of staff) {
    const cur = map.get(s.dept_id) ?? { emp_count: 0, total_salary: 0 };
    cur.emp_count += 1;
    cur.total_salary += s.salary;
    map.set(s.dept_id, cur);
  }
  return Array.from(map.entries()).map(([dept_id, agg]) => ({
    dept_id,
    dept_name: depts.find((d) => d.dept_id === dept_id)?.dept_name ?? '',
    emp_count: agg.emp_count,
    total_salary: agg.total_salary,
  }));
}

export function evaluateJoinRowCount(
  depts: DeptRow[],
  staff: StaffRow[],
  joinType: 'INNER' | 'LEFT',
): number {
  let count = 0;
  for (const d of depts) {
    const matched = staff.filter((s) => s.dept_id === d.dept_id);
    if (matched.length > 0) {
      count += matched.length;
    } else if (joinType === 'LEFT') {
      count += 1;
    }
  }
  return count;
}

function buildDataset(rng: ReturnType<typeof createRng>): {
  depts: DeptRow[];
  staff: StaffRow[];
} {
  const pickedNames = rng.shuffle([...THAI_NAMES]).slice(0, 6);
  const depts: DeptRow[] = DEPT_NAMES.map((name, i) => ({
    dept_id: i + 1,
    dept_name: name,
  }));

  // Guarantee dept_id 4 has 0 employees so INNER vs LEFT JOIN always differs cleanly!
  const activeDeptIds = [1, 1, 2, 2, 3, rng.pick([1, 2])];
  const shuffledDeptAssignments = rng.shuffle(activeDeptIds);

  // Distinct salary pools all summing to 192,000 + 6 * salaryOffset -> exact integer AVG
  const salaryOffset = rng.pick([0, 2000, 4000]);
  const basePool = rng.pick([
    [22000, 26000, 30000, 34000, 38000, 42000],
    [20000, 24000, 28000, 30000, 42000, 48000],
    [20000, 22000, 34000, 36000, 38000, 42000],
  ]);
  const salaries = rng.shuffle(basePool.map((s) => s + salaryOffset));

  const nullCount = rng.pick([1, 2]);
  const bonusPattern = rng.shuffle([
    ...Array.from({ length: nullCount }, () => null),
    ...Array.from({ length: 6 - nullCount }, (_, k) => 2000 + k * 1000),
  ]);

  const staff: StaffRow[] = pickedNames.map((name, i) => ({
    emp_id: 101 + i,
    full_name: name,
    dept_id: shuffledDeptAssignments[i]!,
    salary: salaries[i]!,
    years_service: rng.int(1, 12),
    bonus: bonusPattern[i] ?? null,
  }));

  return { depts, staff };
}

function buildAndConditionQuestion(
  seed: number,
  index: number,
  staff: StaffRow[],
  staffTableMd: string,
  rng: ReturnType<typeof createRng>,
): Question {
  const minSal = rng.pick([26000, 28000, 30000]);
  const minYears = rng.pick([4, 5, 6]);
  const matched = evaluateWhereCount(
    staff,
    (r) => r.salary >= minSal && r.years_service >= minYears,
  );
  const orCount = evaluateWhereCount(
    staff,
    (r) => r.salary >= minSal || r.years_service >= minYears,
  );
  const correct = `${matched} แถว`;
  const candidateCounts = [
    orCount,
    matched + 1,
    matched + 2,
    staff.length,
    Math.max(0, matched - 1),
    0,
    1,
    2,
    3,
    4,
    5,
  ];
  const distractors = candidateCounts.map((c) => `${c} แถว`);
  const { choices, answerIndex } = buildUniqueChoices(correct, distractors, rng);

  return {
    id: `gen-sql-${seed}-${index}`,
    packId: 'phase-b-computer-core',
    subject: 'software-data',
    topic: 'database',
    subtopic: 'SQL เงื่อนไข AND',
    taxonomyTag: 'database.sql',
    difficulty: 2,
    type: 'single-choice',
    stem: `พิจารณาตาราง \`staff\`:\n\n${staffTableMd}\n\nคำสั่ง \`SELECT COUNT(*) FROM staff WHERE salary >= ${minSal} AND years_service >= ${minYears};\` จะคืนค่ากี่แถว`,
    choices,
    answer: answerIndex,
    explanation: `ตัวดำเนินการ \`AND\` ต้องเป็นจริงทั้งสองเงื่อนไขพร้อมกัน (เงินเดือน ≥ ${minSal.toLocaleString('th-TH')} และอายุราชการ ≥ ${minYears} ปี) เมื่อตรวจทีละแถวจะพบข้อมูลที่ตรงเงื่อนไขครบทั้งสองข้อจำนวน ${matched} แถว`,
    references: [],
    tags: ['สุ่มอัตโนมัติ', 'SQL', 'WHERE'],
    source: 'original',
    reviewStatus: 'verified',
    version: 1,
  };
}

export function generateSqlQuestion(
  seed: number,
  index: number,
  difficulty?: DifficultyLevel,
): Question {
  const rng = createRng(`sql-${seed}-${index}`);
  const level: DifficultyLevel = difficulty ?? (rng.pick([1, 2, 3]) as DifficultyLevel);
  const { depts, staff } = buildDataset(rng);

  const staffTableMd = renderMarkdownTable(
    ['emp_id', 'full_name', 'dept_id', 'salary', 'years_service'],
    staff.map((r) => [r.emp_id, r.full_name, r.dept_id, r.salary, r.years_service]),
  );

  if (level === 1) {
    const mode = rng.int(0, 2);
    if (mode === 0) {
      // Predict result of WHERE + ORDER BY DESC LIMIT 1
      const threshold = rng.pick([25000, 28000, 32000]);
      const filtered = staff
        .filter((r) => r.salary >= threshold)
        .sort((a, b) => b.salary - a.salary);
      const top = filtered[0]!;
      const lowestFiltered = filtered[filtered.length - 1]!;
      const others = staff.filter((r) => r.emp_id !== top.emp_id);
      const distractors = [lowestFiltered.full_name, ...others.map((r) => r.full_name)];
      const { choices, answerIndex } = buildUniqueChoices(top.full_name, distractors, rng);

      return {
        id: `gen-sql-${seed}-${index}`,
        packId: 'phase-b-computer-core',
        subject: 'software-data',
        topic: 'database',
        subtopic: 'SQL WHERE และ ORDER BY',
        taxonomyTag: 'database.sql',
        difficulty: 1,
        type: 'single-choice',
        stem: `พิจารณาตาราง \`staff\` ต่อไปนี้:\n\n${staffTableMd}\n\nเมื่อรันคำสั่ง SQL:\n\`\`\`sql\nSELECT full_name\nFROM staff\nWHERE salary >= ${threshold}\nORDER BY salary DESC\nLIMIT 1;\n\`\`\`\nผลลัพธ์ที่ได้คือรายชื่อใด`,
        choices,
        answer: answerIndex,
        explanation: `เงื่อนไข \`WHERE salary >= ${threshold}\` คัดกรองแถวได้ ${filtered.length} คน จากนั้น \`ORDER BY salary DESC\` เรียงเงินเดือนจากมากไปน้อย และ \`LIMIT 1\` เลือกแถวแรกสุดคือ ${top.full_name} (เงินเดือน ${top.salary.toLocaleString('th-TH')} บาท)`,
        references: [],
        tags: ['สุ่มอัตโนมัติ', 'SQL', 'ORDER BY'],
        source: 'original',
        reviewStatus: 'verified',
        version: 1,
      };
    }

    if (mode === 1) {
      // IS NULL vs = NULL & COUNT(*) vs COUNT(col)
      const staffWithBonusMd = renderMarkdownTable(
        ['emp_id', 'full_name', 'dept_id', 'salary', 'bonus'],
        staff.map((r) => [r.emp_id, r.full_name, r.dept_id, r.salary, r.bonus ?? 'NULL']),
      );
      const nullCount = evaluateIsNullCount(staff, 'bonus');
      const nonNullCount = staff.length - nullCount;
      const correct = `SELECT COUNT(*) FROM staff WHERE bonus IS NULL; (${nullCount} แถว)`;
      const distractors = [
        `SELECT COUNT(*) FROM staff WHERE bonus = NULL; (${nullCount} แถว)`,
        `SELECT COUNT(bonus) FROM staff; (${nonNullCount} แถว)`,
        `SELECT COUNT(*) FROM staff WHERE bonus IS NOT NULL; (${nonNullCount} แถว)`,
      ];
      const { choices, answerIndex } = buildUniqueChoices(correct, distractors, rng);

      return {
        id: `gen-sql-${seed}-${index}`,
        packId: 'phase-b-computer-core',
        subject: 'software-data',
        topic: 'database',
        subtopic: 'SQL เงื่อนไข IS NULL',
        taxonomyTag: 'database.sql',
        difficulty: 1,
        type: 'single-choice',
        stem: `พิจารณาตาราง \`staff\` (ค่าว่างแสดงเป็น \`NULL\`):\n\n${staffWithBonusMd}\n\nหากต้องการนับจำนวนเจ้าหน้าที่ที่ยังไม่ได้รับโบนัส (\`bonus\` เป็นค่าว่าง) ข้อใดคือคำสั่ง SQL ที่ถูกต้องและได้ผลลัพธ์ตรงตามข้อมูล`,
        choices,
        answer: answerIndex,
        explanation: `ในภาษา SQL การตรวจสอบค่าว่างต้องใช้ \`IS NULL\` ห้ามใช้ \`= NULL\` (เพราะการเปรียบเทียบกับ NULL ด้วยเครื่องหมาย \`=\` จะให้ผลเป็น UNKNOWN เสมอ) ส่วน \`COUNT(bonus)\` จะนับเฉพาะแถวที่ไม่เป็น NULL ได้ ${nonNullCount} แถว ดังนั้นคำสั่งที่ถูกต้องคือ \`WHERE bonus IS NULL\` ซึ่งนับได้ ${nullCount} แถว`,
        references: [],
        tags: ['สุ่มอัตโนมัติ', 'SQL', 'IS NULL', 'COUNT'],
        source: 'original',
        reviewStatus: 'verified',
        version: 1,
      };
    }

    // Mode 2: AVG(salary) calculation
    const avg = evaluateAvgSalary(staff);
    const totalSalary = staff.reduce((sum, r) => sum + r.salary, 0);
    const correct = `${avg.toLocaleString('th-TH')} บาท`;
    const distractors = [
      `${(avg + 2000).toLocaleString('th-TH')} บาท`,
      `${(avg - 2000).toLocaleString('th-TH')} บาท`,
      `${(avg + 4000).toLocaleString('th-TH')} บาท`,
    ];
    const { choices, answerIndex } = buildUniqueChoices(correct, distractors, rng);

    return {
      id: `gen-sql-${seed}-${index}`,
      packId: 'phase-b-computer-core',
      subject: 'software-data',
      topic: 'database',
      subtopic: 'SQL ฟังก์ชัน AVG',
      taxonomyTag: 'database.sql',
      difficulty: 1,
      type: 'single-choice',
      stem: `พิจารณาตาราง \`staff\` ต่อไปนี้:\n\n${staffTableMd}\n\nคำสั่ง \`SELECT AVG(salary) FROM staff;\` จะคืนค่าเท่าใด`,
      choices,
      answer: answerIndex,
      explanation: `ฟังก์ชัน \`AVG(salary)\` คำนวณค่าเฉลี่ยเลขคณิตของคอลัมน์เงินเดือนทั้ง ${staff.length} แถว โดยนำผลรวม ${totalSalary.toLocaleString('th-TH')} บาท หารด้วย ${staff.length} คน ได้ค่าเฉลี่ยเท่ากับ ${avg.toLocaleString('th-TH')} บาท`,
      references: [],
      tags: ['สุ่มอัตโนมัติ', 'SQL', 'AVG'],
      source: 'original',
      reviewStatus: 'verified',
      version: 1,
    };
  }

  if (level === 2) {
    const mode = rng.int(0, 2);
    if (mode === 0) {
      // Pick the correct SQL query for GROUP BY + HAVING
      const minBudget = rng.pick([50000, 60000, 70000]);
      const correctSql = `SELECT dept_id, SUM(salary) FROM staff GROUP BY dept_id HAVING SUM(salary) > ${minBudget};`;
      const distractors = [
        `SELECT dept_id, SUM(salary) FROM staff WHERE SUM(salary) > ${minBudget} GROUP BY dept_id;`,
        `SELECT dept_id, SUM(salary) FROM staff HAVING SUM(salary) > ${minBudget};`,
        `SELECT dept_id, COUNT(salary) FROM staff WHERE salary > ${minBudget} ORDER BY dept_id;`,
      ];
      const { choices, answerIndex } = buildUniqueChoices(correctSql, distractors, rng);
      return {
        id: `gen-sql-${seed}-${index}`,
        packId: 'phase-b-computer-core',
        subject: 'software-data',
        topic: 'database',
        subtopic: 'SQL GROUP BY และ HAVING',
        taxonomyTag: 'database.sql',
        difficulty: 2,
        type: 'single-choice',
        stem: `จากตาราง \`staff(emp_id, full_name, dept_id, salary)\` หากต้องการแสดงรหัสกอง (\`dept_id\`) และผลรวมเงินเดือนของแต่ละกอง เฉพาะกองที่มีผลรวมเงินเดือนมากกว่า ${minBudget.toLocaleString('th-TH')} บาท คำสั่ง SQL ใดถูกต้อง`,
        choices,
        answer: answerIndex,
        explanation: `เมื่อต้องการรวมค่าแยกตามกลุ่มต้องระบุ \`GROUP BY dept_id\` และเงื่อนไขที่กรองผลลัพธ์ของฟังก์ชันรวมกลุ่ม (\`SUM(salary) > ${minBudget}\`) ต้องเขียนในอนุประโยค \`HAVING\` ไม่สามารถเขียนใน \`WHERE\` ได้เพราะ \`WHERE\` ทำงานก่อนการจัดกลุ่ม`,
        references: [],
        tags: ['สุ่มอัตโนมัติ', 'SQL', 'GROUP BY', 'HAVING'],
        source: 'original',
        reviewStatus: 'verified',
        version: 1,
      };
    }

    if (mode === 1) {
      // Predict result of GROUP BY + HAVING
      const grouped = evaluateGroupByDeptSum(staff, depts).sort(
        (a, b) => b.total_salary - a.total_salary,
      );
      const highest = grouped[0]!;
      const second = grouped[1]!;
      const cutoff = Math.floor((highest.total_salary + second.total_salary) / 2);

      // Self-verify strictly 1 group passes cutoff (handle tie cleanly)
      const passing = grouped.filter((g) => g.total_salary > cutoff);
      if (passing.length === 1) {
        const winner = passing[0]!;
        const correct = `dept_id = ${winner.dept_id} (รวม ${winner.total_salary.toLocaleString('th-TH')} บาท)`;
        const distractors = [
          ...grouped
            .filter((g) => g.dept_id !== winner.dept_id)
            .map((g) => `dept_id = ${g.dept_id} (รวม ${g.total_salary.toLocaleString('th-TH')} บาท)`),
          `dept_id = 4 (รวม 0 บาท)`,
          `ไม่มีข้อมูลที่ตรงเงื่อนไข (0 แถว)`,
        ];
        const { choices, answerIndex } = buildUniqueChoices(correct, distractors, rng);
        return {
          id: `gen-sql-${seed}-${index}`,
          packId: 'phase-b-computer-core',
          subject: 'software-data',
          topic: 'database',
          subtopic: 'ทำนายผลลัพธ์ GROUP BY + HAVING',
          taxonomyTag: 'database.sql',
          difficulty: 2,
          type: 'single-choice',
          stem: `พิจารณาตาราง \`staff\`:\n\n${staffTableMd}\n\nเมื่อรันคำสั่ง:\n\`\`\`sql\nSELECT dept_id, SUM(salary) AS total_sal\nFROM staff\nGROUP BY dept_id\nHAVING SUM(salary) > ${cutoff};\n\`\`\`\nผลลัพธ์ที่ได้คือข้อใด`,
          choices,
          answer: answerIndex,
          explanation: `เมื่อจัดกลุ่มตาม \`dept_id\` แล้วรวมเงินเดือนแต่ละกอง จะได้ ${grouped.map((g) => `dept_id ${g.dept_id} = ${g.total_salary.toLocaleString('th-TH')}`).join(', ')} มีเพียงกองเดียวที่ผลรวมเกิน ${cutoff.toLocaleString('th-TH')} บาท คือ ${correct}`,
          references: [],
          tags: ['สุ่มอัตโนมัติ', 'SQL', 'GROUP BY', 'HAVING'],
          source: 'original',
          reviewStatus: 'verified',
          version: 1,
        };
      }
    }

    // Mode 2 (and tie fallback): compound WHERE AND count
    return buildAndConditionQuestion(seed, index, staff, staffTableMd, rng);
  }

  // Level 3: INNER JOIN vs LEFT JOIN OR Scalar Subquery
  const mode = rng.int(0, 1);
  if (mode === 0) {
    const deptTableMd = renderMarkdownTable(
      ['dept_id', 'dept_name'],
      depts.map((d) => [d.dept_id, d.dept_name]),
    );
    const joinType = rng.pick<'INNER' | 'LEFT'>(['INNER', 'LEFT']);
    const expectedRows = evaluateJoinRowCount(depts, staff, joinType);
    const otherRows = evaluateJoinRowCount(depts, staff, joinType === 'INNER' ? 'LEFT' : 'INNER');
    const crossRows = depts.length * staff.length;

    const correct = `${expectedRows} แถว`;
    const distractors = [
      `${otherRows} แถว`,
      `${depts.length} แถว`,
      `${crossRows} แถว`,
      `${expectedRows + 2} แถว`,
    ];
    const { choices, answerIndex } = buildUniqueChoices(correct, distractors, rng);

    return {
      id: `gen-sql-${seed}-${index}`,
      packId: 'phase-b-computer-core',
      subject: 'software-data',
      topic: 'database',
      subtopic: 'SQL INNER JOIN กับ LEFT JOIN',
      taxonomyTag: 'database.sql',
      difficulty: 3,
      type: 'single-choice',
      stem: `กำหนด 2 ตารางต่อไปนี้:\n\n**ตาราง \`departments\`**\n${deptTableMd}\n\n**ตาราง \`staff\`**\n${staffTableMd}\n\nเมื่อรันคำสั่ง:\n\`\`\`sql\nSELECT d.dept_name, s.full_name\nFROM departments d\n${joinType} JOIN staff s ON d.dept_id = s.dept_id;\n\`\`\`\nผลลัพธ์จะมีจำนวนกี่แถว`,
      choices,
      answer: answerIndex,
      explanation:
        joinType === 'LEFT'
          ? `ตาราง \`staff\` มีเจ้าหน้าที่ ${staff.length} คน กระจายอยู่ในกอง 1–3 ส่วนกอง 4 (${depts[3]!.dept_name}) ยังไม่มีเจ้าหน้าที่ การใช้ \`LEFT JOIN\` จะเก็บแถวจากตารางซ้าย (\`departments\`) ไว้ครบทุกกอง โดยกอง 4 จะแสดงคู่กับ \`NULL\` 1 แถว รวมเป็น ${staff.length} + 1 = ${expectedRows} แถว`
          : `การใช้ \`INNER JOIN\` จะแสดงเฉพาะแถวที่จับคู่ \`dept_id\` กันได้ทั้งสองตาราง กอง 4 (${depts[3]!.dept_name}) ไม่มีเจ้าหน้าที่จึงไม่ปรากฏในผลลัพธ์ คงเหลือเท่ากับจำนวนเจ้าหน้าที่ที่จับคู่ได้คือ ${expectedRows} แถว`,
      references: [],
      tags: ['สุ่มอัตโนมัติ', 'SQL', `${joinType} JOIN`],
      source: 'original',
      reviewStatus: 'verified',
      version: 1,
    };
  }

  // Level 3 Mode 1: Scalar Subquery WHERE salary > (SELECT AVG(salary) FROM staff)
  const avgSalary = evaluateAvgSalary(staff);
  const aboveAvgRows = evaluateSubqueryAboveAvg(staff);
  const verifiedCount = evaluateAvgFilterCount(staff, (r, avg) => r.salary > avg);
  if (aboveAvgRows.length !== verifiedCount) {
    throw new Error('Subquery above-average self-verification failed');
  }

  const correct = `SELECT full_name FROM staff WHERE salary > (SELECT AVG(salary) FROM staff); (${aboveAvgRows.length} แถว)`;
  const distractors = [
    `SELECT full_name FROM staff WHERE salary > AVG(salary); (${aboveAvgRows.length} แถว)`,
    `SELECT full_name FROM staff GROUP BY full_name HAVING salary > AVG(salary); (${aboveAvgRows.length} แถว)`,
    `SELECT full_name FROM staff WHERE salary >= (SELECT MAX(salary) FROM staff); (1 แถว)`,
  ];
  const { choices, answerIndex } = buildUniqueChoices(correct, distractors, rng);
  const matchedNames = aboveAvgRows.map((r) => `${r.full_name} (${r.salary.toLocaleString('th-TH')})`).join(', ');

  return {
    id: `gen-sql-${seed}-${index}`,
    packId: 'phase-b-computer-core',
    subject: 'software-data',
    topic: 'database',
    subtopic: 'SQL Subquery (Scalar)',
    taxonomyTag: 'database.sql',
    difficulty: 3,
    type: 'single-choice',
    stem: `พิจารณาตาราง \`staff\`:\n\n${staffTableMd}\n\nหากต้องการดึงรายชื่อเจ้าหน้าที่ที่มีเงินเดือน **สูงกว่าค่าเฉลี่ยของทั้งตาราง** ข้อใดคือคำสั่ง SQL ที่ถูกต้องตามไวยากรณ์และจำนวนแถวผลลัพธ์`,
    choices,
    answer: answerIndex,
    explanation: `ไม่สามารถใช้ฟังก์ชันรวมกลุ่ม \`AVG(salary)\` ในอนุประโยค \`WHERE\` โดยตรงได้ ต้องเขียนเป็น Scalar Subquery \`(SELECT AVG(salary) FROM staff)\` เพื่อหาค่าเฉลี่ยทั้งตารางก่อน (ได้ ${avgSalary.toLocaleString('th-TH')} บาท) แล้วจึงนำไปเปรียบเทียบใน \`WHERE\` พบผู้ที่มีเงินเดือนสูงกว่าค่าเฉลี่ยจำนวน ${aboveAvgRows.length} แถว ได้แก่ ${matchedNames}`,
    references: [],
    tags: ['สุ่มอัตโนมัติ', 'SQL', 'Subquery', 'AVG'],
    source: 'original',
    reviewStatus: 'verified',
    version: 1,
  };
}
