import React from 'react';

function formatSimpleMath(expr: string): React.ReactNode[] {
  const normalized = expr
    .replace(/\\ge/g, '≥')
    .replace(/\\le/g, '≤')
    .replace(/\\times/g, '×')
    .replace(/\\cdot/g, '·')
    .replace(/\\div/g, '÷')
    .replace(/\\rightarrow/g, '→')
    .replace(/\\neq/g, '≠');

  const out: React.ReactNode[] = [];
  const supRegex = /\^(\{[^}]+\}|[0-9a-zA-Z]+)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = supRegex.exec(normalized)) !== null) {
    if (m.index > last) out.push(normalized.slice(last, m.index));
    const rawSup = m[1] ?? '';
    const cleanSup = rawSup.startsWith('{') && rawSup.endsWith('}') ? rawSup.slice(1, -1) : rawSup;
    out.push(<sup key={`sup-${k++}`}>{cleanSup}</sup>);
    last = supRegex.lastIndex;
  }
  if (last < normalized.length) out.push(normalized.slice(last));
  return out;
}

export function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*|\$[^$\n]+\$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={key++} className="font-semibold text-foreground">
          {renderInlineMarkdown(token.slice(2, -2))}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={key++}
          className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[0.9em] text-primary"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={key++} className="italic text-muted-foreground">
          {renderInlineMarkdown(token.slice(1, -1))}
        </em>,
      );
    } else if (token.startsWith('$') && token.endsWith('$')) {
      parts.push(
        <span key={key++} className="font-mono text-[0.95em] text-foreground">
          {formatSimpleMath(token.slice(1, -1))}
        </span>,
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}
