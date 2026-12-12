import { AlertTriangle, BookMarked, CheckCircle2 } from 'lucide-react';
import type { ContentReference, ReviewStatus } from '@/packs/schema';
import { Badge } from '@/components/ui/badge';

interface LawReviewBadgeProps {
  reviewStatus: ReviewStatus;
  hasLawReference: boolean;
}

export function LawReviewBadge({ reviewStatus, hasLawReference }: LawReviewBadgeProps) {
  if (!hasLawReference) return null;

  if (reviewStatus === 'needs-review' || reviewStatus === 'draft') {
    return (
      <Badge variant="warning" className="gap-1">
        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
        <span>รอตรวจสอบความถูกต้องทางกฎหมาย</span>
      </Badge>
    );
  }

  return (
    <Badge variant="success" className="gap-1">
      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
      <span>ตรวจสอบข้อกฎหมายแล้ว</span>
    </Badge>
  );
}

interface LawCitationBoxProps {
  references?: ContentReference[];
  reviewStatus?: ReviewStatus;
}

export function LawCitationBox({ references, reviewStatus }: LawCitationBoxProps) {
  if (!references || references.length === 0) return null;

  return (
    <div className="rounded-lg border border-primary/20 bg-primary/5 p-3.5 text-xs">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-semibold text-primary">
          <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
          <span>แหล่งอ้างอิงทางกฎหมาย / แหล่งข้อมูล</span>
        </div>
        {reviewStatus === 'needs-review' && (
          <span className="font-medium text-warning">
            * ข้อกฎหมายนี้อยู่ระหว่างรอผู้เชี่ยวชาญตรวจสอบยืนยัน
          </span>
        )}
      </div>
      <ul className="space-y-1 text-foreground/90">
        {references.map((ref, idx) => (
          <li key={idx}>
            •{' '}
            {ref.url ? (
              <a
                href={ref.url}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-primary underline"
              >
                {ref.label}
              </a>
            ) : (
              <span className="font-medium">{ref.label}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
