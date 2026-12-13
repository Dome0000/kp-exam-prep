import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, BarChart3, CheckCircle2, PenTool } from 'lucide-react';
import type { ProfileCoverageSummary } from '@/engine/topicCoverage';
import { formatPercent } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

interface TopicCoveragePanelProps {
  coverage: ProfileCoverageSummary;
  profileNameTh: string;
}

export function TopicCoveragePanel({ coverage, profileNameTh }: TopicCoveragePanelProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>ความพร้อมรายหัวข้อตามน้ำหนักโปรไฟล์</span>
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs">
              เทียบความแม่นยำของคุณกับสัดส่วนคะแนนของโปรไฟล์ &ldquo;{profileNameTh}&rdquo; ({coverage.totalItems} ข้อ • {coverage.totalMaxScore} คะแนน)
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant={coverage.overallWeightedReadinessPct >= 60 ? 'success' : 'secondary'}>
              ความพร้อมถ่วงน้ำหนัก {formatPercent(coverage.overallWeightedReadinessPct)}
            </Badge>
            <Button asChild variant="outline" size="sm">
              <Link to="/profiles">เปลี่ยนโปรไฟล์</Link>
            </Button>
          </div>
        </div>

        {coverage.highWeightWeakSections.length > 0 && (
          <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs text-foreground">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            <div>
              <strong>จุดสำคัญที่ควรเร่งเก็บคะแนน ({coverage.highWeightWeakSections.length} หมวด):</strong>{' '}
              หมวดที่มีน้ำหนักคะแนนสูง (≥ 10%) แต่ความแม่นยำยังต่ำกว่า 60% หรือยังไม่ได้ฝึก ได้แก่{' '}
              {coverage.highWeightWeakSections
                .slice(0, 3)
                .map((s) => `${s.labelTh} (${formatPercent(s.weightPct)})`)
                .join(', ')}
            </div>
          </div>
        )}
      </CardHeader>

      <CardContent className="divide-y divide-border pt-0">
        {coverage.sections.map((sec) => {
          const masteryDisplay =
            sec.masteryPct !== null ? formatPercent(sec.masteryPct) : 'ยังไม่เคยฝึก';
          const barVal = sec.masteryPct ?? 0;

          return (
            <div
              key={sec.sectionId}
              className="flex flex-col gap-2.5 py-3.5 first:pt-2 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">{sec.labelTh}</span>
                  <Badge variant="outline">
                    น้ำหนัก {formatPercent(sec.weightPct)} ({sec.items} ข้อ)
                  </Badge>
                  {sec.isHighWeightWeak && (
                    <Badge variant="destructive">น้ำหนักสูง • ควรเร่งฝึก</Badge>
                  )}
                  {sec.masteryPct !== null && sec.masteryPct >= 75 && (
                    <Badge variant="success">
                      <CheckCircle2 className="mr-1 h-3 w-3" /> แข็งแรง
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-full max-w-xs">
                    <Progress
                      value={barVal}
                      aria-label={`ความแม่นยำหมวด ${sec.labelTh}`}
                      indicatorClassName={
                        sec.masteryPct === null
                          ? 'bg-muted-foreground/30'
                          : sec.masteryPct >= 70
                            ? 'bg-success'
                            : sec.masteryPct >= 50
                              ? 'bg-warning'
                              : 'bg-destructive'
                      }
                    />
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {masteryDisplay}
                    {sec.attempts > 0 ? ` (${sec.correct}/${sec.attempts} ครั้ง)` : ''} • คลัง{' '}
                    {sec.bankCount} ข้อ
                  </span>
                </div>
              </div>

              <Button asChild size="sm" variant={sec.isHighWeightWeak ? 'default' : 'outline'}>
                <Link
                  to={`/practice/run?tagPattern=${encodeURIComponent(sec.tagPattern)}&limit=10`}
                >
                  <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>ฝึกหมวดนี้</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
