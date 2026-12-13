import React from 'react';
import { cn } from '@/lib/utils';
import { renderInlineMarkdown } from './inlineMarkdown';

function splitTableRow(row: string): string[] {
  return row
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isTableSeparatorRow(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = splitTableRow(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function isTableStart(lines: string[], idx: number): boolean {
  const cur = (lines[idx] ?? '').trim();
  const next = (lines[idx + 1] ?? '').trim();
  return cur.startsWith('|') && cur.includes('|', 1) && isTableSeparatorRow(next);
}

export function MarkdownRenderer({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code blocks (```sql ... ```)
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !(lines[i] ?? '').trim().startsWith('```')) {
        codeLines.push(lines[i] ?? '');
        i += 1;
      }
      if (i < lines.length && (lines[i] ?? '').trim().startsWith('```')) {
        i += 1;
      }
      blocks.push(
        <div
          key={blockKey++}
          className="overflow-x-auto rounded-xl border border-border bg-secondary/70 p-3.5"
        >
          {lang && (
            <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {lang}
            </div>
          )}
          <pre className="font-mono text-xs leading-relaxed text-foreground sm:text-sm">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>,
      );
      continue;
    }

    // GFM Markdown tables (| h1 | h2 |)
    if (isTableStart(lines, i)) {
      const headers = splitTableRow(lines[i] ?? '');
      i += 2; // skip header & separator rows
      const bodyRows: string[][] = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('|')) {
        bodyRows.push(splitTableRow(lines[i] ?? ''));
        i += 1;
      }
      blocks.push(
        <div
          key={blockKey++}
          className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs"
        >
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead className="bg-secondary/75">
              <tr className="border-b border-border">
                {headers.map((h, hIdx) => (
                  <th
                    key={hIdx}
                    className="whitespace-nowrap px-3 py-2 font-semibold text-foreground"
                  >
                    {renderInlineMarkdown(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {bodyRows.map((row, rIdx) => (
                <tr key={rIdx} className="even:bg-secondary/25">
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} className="px-3 py-2 text-foreground/95">
                      {renderInlineMarkdown(row[cIdx] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h3 key={blockKey++} className="pt-2 text-base font-bold text-foreground">
          {renderInlineMarkdown(trimmed.slice(4))}
        </h3>,
      );
      i += 1;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      blocks.push(
        <h2 key={blockKey++} className="pt-3 text-lg font-bold text-primary">
          {renderInlineMarkdown(trimmed.slice(3))}
        </h2>,
      );
      i += 1;
      continue;
    }

    // Blockquote / Callout
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('>')) {
        quoteLines.push((lines[i] ?? '').trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={blockKey++}
          className="rounded-xl border-l-4 border-primary bg-primary/5 px-4 py-3 text-sm text-foreground/95"
        >
          {quoteLines.map((ql, idx) => (
            <p key={idx} className="thai-prose">
              {renderInlineMarkdown(ql)}
            </p>
          ))}
        </blockquote>,
      );
      continue;
    }

    // Unordered list
    if (/^[-•*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-•*]\s+/.test((lines[i] ?? '').trim())) {
        items.push((lines[i] ?? '').trim().replace(/^[-•*]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul key={blockKey++} className="list-disc space-y-1.5 pl-5 text-sm sm:text-base">
          {items.map((item, idx) => (
            <li key={idx} className="thai-prose">
              {renderInlineMarkdown(item)}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? '').trim())) {
        items.push((lines[i] ?? '').trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol key={blockKey++} className="list-decimal space-y-1.5 pl-5 text-sm sm:text-base">
          {items.map((item, idx) => (
            <li key={idx} className="thai-prose">
              {renderInlineMarkdown(item)}
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // Paragraph (collect consecutive plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      (lines[i] ?? '').trim() !== '' &&
      !(lines[i] ?? '').trim().startsWith('#') &&
      !(lines[i] ?? '').trim().startsWith('>') &&
      !(lines[i] ?? '').trim().startsWith('```') &&
      !isTableStart(lines, i) &&
      !/^[-•*]\s+/.test((lines[i] ?? '').trim()) &&
      !/^\d+\.\s+/.test((lines[i] ?? '').trim())
    ) {
      paraLines.push((lines[i] ?? '').trim());
      i += 1;
    }

    blocks.push(
      <p key={blockKey++} className="thai-prose whitespace-pre-line text-sm sm:text-base">
        {renderInlineMarkdown(paraLines.join('\n'))}
      </p>,
    );
  }

  return <div className={cn('space-y-3 text-foreground/95', className)}>{blocks}</div>;
}
