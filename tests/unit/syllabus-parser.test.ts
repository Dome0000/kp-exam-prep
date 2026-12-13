import { describe, expect, it } from 'vitest';
import {
  buildSectionsFromParsedLines,
  normalizeThaiText,
  parseSyllabusText,
} from '@/engine/syllabusParser';
import { loadExamPack } from '@/packs/registry';

describe('Offline Thai/EN Syllabus Parser', () => {
  it('normalizes Thai numerals and maps verbatim recruitment announcement lines accurately', async () => {
    expect(normalizeThaiText('(๑๒) พ.ร.บ. พ.ศ. ๒๕๖๘')).toBe('(12) พ.ร.บ. พ.ศ. 2568');

    const pack = await loadExamPack('phase-b-computer-core');
    expect(pack.keywordDictionary).toBeDefined();

    const sampleAnnouncement = `
(๑) ความรู้เกี่ยวกับโครงสร้างข้อมูล และการจัดการฐานข้อมูล (SQL / NoSQL)
(๒) ความรู้เกี่ยวกับระบบเครือข่ายคอมพิวเตอร์และการสื่อสารข้อมูล
(๓) ความรู้เกี่ยวกับการรักษาความมั่นคงปลอดภัยไซเบอร์
(๔) ความรู้เบื้องต้นเกี่ยวกับประมวลรัษฎากรและกรมสรรพากร
(๕) พระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. ๒๕๖๒ และพระราชบัญญัติการรักษาความมั่นคงปลอดภัยไซเบอร์ พ.ศ. ๒๕๖๒
(๖) ประกาศกระทรวงดิจิทัลเพื่อเศรษฐกิจและสังคม เรื่อง หลักเกณฑ์การเก็บรักษาข้อมูลจราจรทางคอมพิวเตอร์ของผู้ให้บริการ พ.ศ. ๒๕๖๔
`;

    const result = parseSyllabusText(sampleAnnouncement, pack.keywordDictionary!);
    expect(result.lines).toHaveLength(6);
    expect(result.matchedCount).toBe(6);
    expect(result.unmatchedCount).toBe(0);

    // Line 1 -> database
    expect(result.lines[0]?.selectedTagPattern).toContain('database');
    // Line 2 -> network
    expect(result.lines[1]?.selectedTagPattern).toContain('network');
    // Line 3 -> security
    expect(result.lines[2]?.selectedTagPattern).toContain('security');
    // Line 4 -> RD addon detected
    expect(result.recommendedAddonIds).toContain('rd-tax-basics');
    // Line 5 -> multi-statute union (PDPA + Cybersecurity)
    expect(result.lines[4]?.selectedTagPattern).toContain('law.pdpa');
    expect(result.lines[4]?.selectedTagPattern).toContain('law.cybersecurity');
    // Line 6 -> DLA 2564 log retention notice
    expect(result.recommendedAddonIds).toContain('local-dla-laws');

    const sections = buildSectionsFromParsedLines(result.lines, 40, 4);
    expect(sections.length).toBeGreaterThanOrEqual(5);
    expect(sections.reduce((sum, s) => sum + s.items, 0)).toBe(40);
  });
});
