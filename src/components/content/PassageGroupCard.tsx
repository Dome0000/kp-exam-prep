import { useState } from 'react';
import { ChevronDown, ChevronUp, FileText, MessageSquare, Scale, Table2 } from 'lucide-react';
import type { PassageGroup } from '@/packs/schema';
import { cn } from '@/lib/utils';
import { MarkdownRenderer } from './MarkdownRenderer';

interface PassageGroupCardProps {
  group: PassageGroup;
  className?: string;
  defaultExpanded?: boolean;
}

const kindMeta: Record<PassageGroup['kind'], { label: string; icon: typeof FileText }> = {
  passage: { label: 'บทความประกอบโจทย์', icon: FileText },
  dialogue: { label: 'บทสนทนาประกอบโจทย์', icon: MessageSquare },
  conditions: { label: 'เงื่อนไขประกอบโจทย์', icon: Scale },
  table: { label: 'ตารางข้อมูลประกอบโจทย์', icon: Table2 },
};

export function PassageGroupCard({
  group,
  className,
  defaultExpanded = true,
}: PassageGroupCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const meta = kindMeta[group.kind];
  const Icon = meta.icon;

  return (
    <section
      aria-label={group.title}
      className={cn('rounded-xl border border-primary/20 bg-secondary/40 shadow-sm', className)}
    >
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{meta.label}</span>
          </div>
          <h3 className="text-base font-semibold text-foreground">{group.title}</h3>
          {group.instruction && (
            <p className="text-xs text-muted-foreground">{group.instruction}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-secondary lg:hidden"
        >
          {expanded ? (
            <>
              <span>ซ่อน</span>
              <ChevronUp className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              <span>แสดงข้อมูล</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </div>

      <div className={cn('border-t border-border/70 p-4 pt-3', !expanded && 'hidden lg:block')}>
        {group.kind === 'table' && group.tableData && (
          <div className="space-y-2">
            {group.tableData.caption && (
              <p className="text-xs font-medium text-muted-foreground">{group.tableData.caption}</p>
            )}
            <div className="overflow-x-auto rounded-lg border border-border bg-card">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-primary/10">
                    {group.tableData.headers.map((header, idx) => (
                      <th
                        key={idx}
                        scope="col"
                        className={cn(
                          'px-3 py-2.5 font-semibold text-foreground',
                          idx > 0 && 'text-right',
                        )}
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {group.tableData.rows.map((row, rowIdx) => (
                    <tr
                      key={rowIdx}
                      className="border-b border-border/60 last:border-b-0 even:bg-muted/35"
                    >
                      {row.map((cell, cellIdx) => (
                        <td
                          key={cellIdx}
                          className={cn(
                            'px-3 py-2',
                            cellIdx === 0
                              ? 'font-medium text-foreground'
                              : 'text-right tabular-nums',
                          )}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {group.kind === 'dialogue' && group.dialogue && (
          <div className="space-y-2.5 rounded-lg border border-border/70 bg-card p-3.5 text-sm">
            {group.dialogue.map((line, idx) => (
              <div key={idx} className="thai-prose">
                <span className="font-semibold text-primary">{line.speaker}: </span>
                <span>{line.text}</span>
              </div>
            ))}
          </div>
        )}

        {(group.kind === 'passage' || group.kind === 'conditions') && group.bodyMarkdown && (
          <div className="rounded-lg border border-border/70 bg-card p-4">
            <MarkdownRenderer content={group.bodyMarkdown} />
          </div>
        )}
      </div>
    </section>
  );
}
