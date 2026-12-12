import { LessonFrontmatterSchema, type ParsedLesson } from './schema';

/**
 * Lightweight, zero-dependency frontmatter parser for lesson Markdown files.
 * Supports key: value strings, numeric values, and YAML inline arrays [a, b].
 */
export function parseLessonMarkdown(rawMarkdown: string, fileHint = 'lesson.md'): ParsedLesson {
  const normalized = rawMarkdown.replace(/\r\n/g, '\n');
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(normalized);
  if (!match) {
    throw new Error(`Missing YAML frontmatter block in ${fileHint}`);
  }

  const frontmatterRaw = match[1] ?? '';
  const bodyMarkdown = (match[2] ?? '').trim();

  const data: Record<string, unknown> = {};
  for (const line of frontmatterRaw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;

    const key = trimmed.slice(0, colonIdx).trim();
    const rawVal = trimmed.slice(colonIdx + 1).trim();

    if (rawVal.startsWith('[') && rawVal.endsWith(']')) {
      const inner = rawVal.slice(1, -1).trim();
      data[key] = inner
        ? inner
            .split(',')
            .map((item) => item.trim().replace(/^["']|["']$/g, ''))
            .filter(Boolean)
        : [];
    } else if (/^\d+$/.test(rawVal)) {
      data[key] = Number(rawVal);
    } else {
      data[key] = rawVal.replace(/^["']|["']$/g, '');
    }
  }

  const parsed = LessonFrontmatterSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error(`Invalid frontmatter in ${fileHint}: ${parsed.error.message}`);
  }

  return {
    ...parsed.data,
    bodyMarkdown,
  };
}
