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

  it('loads 500 original questions (250 analytical, 125 english, 125 civics), 16 Markdown lessons, 40 passage groups, and 25 law flashcards', async () => {
    const pack = await loadExamPack('pak-kor');
    expect(pack.questions).toHaveLength(500);
    expect(pack.lessons).toHaveLength(16);
    expect(pack.passages).toHaveLength(40);
    expect(pack.flashcards).toHaveLength(25);

    // Verify passages from both passages.json and passages/*.json are loaded
    expect(pack.passagesById['pg-table-budget']).toBeDefined();
    expect(pack.passagesById['pg-table-2']).toBeDefined();
    expect(pack.passagesById['pg-symbol-set2']).toBeDefined();
    expect(pack.passagesById['pg-en-dialogue-2']).toBeDefined();

    const analytical = pack.questions.filter((q) => q.subject === 'analytical');
    const english = pack.questions.filter((q) => q.subject === 'english');
    const civics = pack.questions.filter((q) => q.subject === 'civics');

    expect(analytical).toHaveLength(250);
    expect(english).toHaveLength(125);
    expect(civics).toHaveLength(125);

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
});
