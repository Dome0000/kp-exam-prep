import { describe, expect, it } from 'vitest';
import { listAvailablePacks, loadExamPack } from '@/packs/registry';
import { QuestionSchema } from '@/packs/schema';

describe('Exam Pack registry and Zod schemas', () => {
  it('auto-discovers content/packs/pak-kor with manifest and subjects', () => {
    const packs = listAvailablePacks();
    expect(packs.length).toBeGreaterThanOrEqual(1);

    const pakKor = packs.find((p) => p.id === 'pak-kor');
    expect(pakKor).toBeDefined();
    expect(pakKor?.type).toBe('phase-a');
    expect(pakKor?.subjects.map((s) => s.id)).toEqual(['analytical', 'english', 'civics']);
  });

  it('loads 830 original questions (450 analytical, 190 english, 190 civics), 16 Markdown lessons, 41 passage groups, and 25 law flashcards', async () => {
    const pack = await loadExamPack('pak-kor');
    expect(pack.questions).toHaveLength(830);
    expect(pack.lessons).toHaveLength(16);
    expect(pack.passages).toHaveLength(41);
    expect(pack.flashcards).toHaveLength(25);

    // Verify passages from both passages.json and passages/*.json are loaded
    expect(pack.passagesById['pg-table-budget']).toBeDefined();
    expect(pack.passagesById['pg-table-2']).toBeDefined();
    expect(pack.passagesById['pg-table-ocsc-sales']).toBeDefined();
    expect(pack.passagesById['pg-symbol-set2']).toBeDefined();
    expect(pack.passagesById['pg-en-dialogue-2']).toBeDefined();

    const analytical = pack.questions.filter((q) => q.subject === 'analytical');
    const english = pack.questions.filter((q) => q.subject === 'english');
    const civics = pack.questions.filter((q) => q.subject === 'civics');

    expect(analytical).toHaveLength(450);
    expect(english).toHaveLength(190);
    expect(civics).toHaveLength(190);

    for (const q of civics) {
      expect(q.references.length).toBeGreaterThanOrEqual(1);
      expect(q.references.some((r) => Boolean(r.lawTitle && r.section))).toBe(true);
    }
  });

  it('rejects law questions without law citations and out-of-range answer indices', () => {
    const missingLawRef = QuestionSchema.safeParse({
      id: 'q-invalid-law',
      packId: 'pak-kor',
      subject: 'civics',
      topic: 'admin-org',
      subtopic: 'กฎหมาย',
      difficulty: 1,
      type: 'single-choice',
      stem: 'คำถามกฎหมายทดสอบความถูกต้องของสกีมา',
      choices: ['ตัวเลือก 1', 'ตัวเลือก 2', 'ตัวเลือก 3', 'ตัวเลือก 4'],
      answer: 0,
      explanation: 'คำอธิบายเหตุผลอย่างละเอียดสำหรับคำถามกฎหมายทดสอบความถูกต้อง',
      references: [],
      tags: ['กฎหมาย'],
      source: 'original',
      reviewStatus: 'needs-review',
      version: 1,
    });
    expect(missingLawRef.success).toBe(false);

    const outOfRangeAnswer = QuestionSchema.safeParse({
      id: 'q-invalid-ans',
      packId: 'pak-kor',
      subject: 'analytical',
      topic: 'number-series',
      subtopic: 'อนุกรม',
      difficulty: 1,
      type: 'single-choice',
      stem: '2, 4, 6, 8, ?',
      choices: ['9', '10', '11', '12'],
      answer: 5,
      explanation: 'ผลต่างเพิ่มขึ้นทีละ 2 ดังนั้นพจน์ถัดไปคือ 10',
      references: [],
      tags: [],
      source: 'original',
      reviewStatus: 'verified',
      version: 1,
    });
    expect(outOfRangeAnswer.success).toBe(false);
  });

  it('accepts safe self-contained figureSvg and rejects unsafe SVG markup', () => {
    const baseQuestion = {
      id: 'q-svg-test',
      packId: 'pak-kor',
      subject: 'analytical',
      topic: 'number-series',
      subtopic: 'อนุกรมรูปภาพ',
      difficulty: 1 as const,
      type: 'single-choice' as const,
      stem: 'รูปถัดไปมีกี่จุด',
      choices: ['1', '2', '3', '4'],
      answer: 3,
      explanation: 'จำนวนจุดเพิ่มขึ้นทีละ 1 จุดในแต่ละรูป จึงได้ 4 จุด',
      references: [],
      tags: ['analytical', 'number-series'],
      source: 'original' as const,
      reviewStatus: 'verified' as const,
      version: 1,
    };

    const validSvg = QuestionSchema.safeParse({
      ...baseQuestion,
      figureSvg:
        "<svg viewBox='0 0 100 40' xmlns='http://www.w3.org/2000/svg' role='img' aria-label='วงกลม'><circle cx='20' cy='20' r='8' stroke='currentColor'/></svg>",
    });
    expect(validSvg.success).toBe(true);

    const scriptSvg = QuestionSchema.safeParse({
      ...baseQuestion,
      figureSvg: '<svg><script>alert(1)</script></svg>',
    });
    expect(scriptSvg.success).toBe(false);

    const handlerSvg = QuestionSchema.safeParse({
      ...baseQuestion,
      figureSvg: '<svg onload="alert(1)"><circle cx="10" cy="10" r="5"/></svg>',
    });
    expect(handlerSvg.success).toBe(false);
  });
});
