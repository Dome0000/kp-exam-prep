import { useState } from 'react';
import { BookOpenCheck, CheckCircle2, ClipboardList, Eye, EyeOff, Info } from 'lucide-react';
import type { WrittenQuestion } from '@/packs/schema';
import { renderInlineMarkdown } from '@/components/content/inlineMarkdown';
import { MarkdownRenderer } from '@/components/content/MarkdownRenderer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

interface WrittenRubricCardProps {
  question: WrittenQuestion;
  questionNumber: number;
  totalQuestions: number;
  onSaveSelfCheck?: (selfScore: number, maxSelfScore: number) => void;
  savedResult?: { selfScore: number; maxSelfScore: number };
}

export function WrittenRubricCard({
  question,
  questionNumber,
  totalQuestions,
  onSaveSelfCheck,
  savedResult,
}: WrittenRubricCardProps) {
  const [draftAnswer, setDraftAnswer] = useState('');
  const [showModelAnswer, setShowModelAnswer] = useState(Boolean(savedResult));
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());

  const maxScore = question.rubricChecklist.reduce((sum, item) => sum + item.points, 0);
  const currentScore = question.rubricChecklist.reduce(
    (sum, item) => (checkedIds.has(item.id) ? sum + item.points : sum),
    0,
  );

  const toggleCriterion = (id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader className="space-y-3 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default">
              ข้อที่ {questionNumber} / {totalQuestions}
            </Badge>
            <Badge variant="secondary">
              {question.formatKind === 'practical' ? 'ฝึกปฏิบัติการ (Practical)' : 'ฝึกอัตนัย (Essay)'}
            </Badge>
            <Badge variant="outline">
              ระดับความยาก {question.difficulty}/3
            </Badge>
          </div>
          {savedResult && (
            <Badge variant="success">
              <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
              ประเมินตนเองแล้ว {savedResult.selfScore}/{savedResult.maxSelfScore} คะแนน
            </Badge>
          )}
        </div>

        {/* Mandatory transparent Thai disclaimer per requirements */}
        <div className="flex items-start gap-2.5 rounded-xl border border-primary/25 bg-primary/5 p-3 text-xs text-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p>
            <strong>โหมดฝึกเขียนตอบและประเมินตนเองด้วยเกณฑ์ Rubric:</strong>{' '}
            แอปพลิเคชันนี้ทำงานแบบออฟไลน์ทั้งหมดและไม่มีระบบตรวจข้อสอบอัตนัยอัตโนมัติ
            ให้คุณร่างคำตอบด้วยตนเองก่อน จากนั้นจึงเปิดดูแนวคำตอบมาตรฐานและติ๊กให้คะแนนตามรายการเกณฑ์ Rubric ด้านล่าง
          </p>
        </div>

        <CardTitle className="text-base font-semibold leading-relaxed text-foreground">
          <MarkdownRenderer content={question.stem} />
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor={`written-draft-${question.id}`}
            className="block text-xs font-semibold text-muted-foreground"
          >
            พื้นที่ร่างคำตอบของคุณ (บันทึกไว้เทียบกับแนวคำตอบมาตรฐาน)
          </label>
          <textarea
            id={`written-draft-${question.id}`}
            rows={6}
            value={draftAnswer}
            onChange={(e) => setDraftAnswer(e.target.value)}
            placeholder="พิมพ์แนวคิด ลำดับขั้นตอน คำสั่ง SQL หรือแผนผังคำตอบของคุณที่นี่ก่อนเปิดดูเฉลย..."
            className="w-full rounded-xl border border-input bg-background p-3.5 text-sm leading-relaxed text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={showModelAnswer ? 'outline' : 'default'}
            onClick={() => setShowModelAnswer((v) => !v)}
          >
            {showModelAnswer ? (
              <>
                <EyeOff className="h-4 w-4" aria-hidden="true" />
                <span>ซ่อนแนวคำตอบมาตรฐาน</span>
              </>
            ) : (
              <>
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>เปิดดูแนวคำตอบมาตรฐานและเกณฑ์ให้คะแนน</span>
              </>
            )}
          </Button>
        </div>

        {showModelAnswer && (
          <div className="space-y-4 border-t border-border pt-4">
            <div className="rounded-xl border border-success/30 bg-success/5 p-4">
              <div className="mb-2 flex items-center gap-2 text-sm font-bold text-success">
                <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
                <span>แนวคำตอบมาตรฐาน</span>
              </div>
              <MarkdownRenderer content={question.modelAnswerMarkdown} />
              {question.explanation && (
                <p className="mt-3 border-t border-success/20 pt-2.5 text-xs text-muted-foreground">
                  <strong>หมายเหตุเพิ่มเติม:</strong> {question.explanation}
                </p>
              )}
            </div>

            <div className="space-y-3 rounded-xl border border-border bg-secondary/30 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <ClipboardList className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>เกณฑ์การประเมินตนเอง (Self-Check Rubric)</span>
                </div>
                <Badge variant={currentScore / maxScore >= 0.6 ? 'success' : 'secondary'}>
                  คะแนนที่ประเมินตนเอง: {currentScore} / {maxScore} คะแนน
                </Badge>
              </div>

              <div className="space-y-2">
                {question.rubricChecklist.map((item) => {
                  const checked = checkedIds.has(item.id);
                  return (
                    <label
                      key={item.id}
                      className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-secondary/40"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCriterion(item.id)}
                        className="mt-1 h-4 w-4 rounded border-input accent-primary"
                      />
                      <span className="flex-1 text-sm text-foreground">
                        {renderInlineMarkdown(item.criterionTh)}
                      </span>
                      <Badge variant="outline" className="shrink-0">
                        +{item.points} คะแนน
                      </Badge>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </CardContent>

      {showModelAnswer && onSaveSelfCheck && (
        <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-secondary/20 py-3">
          <span className="text-xs text-muted-foreground">
            {currentScore / maxScore >= 0.6
              ? 'เกณฑ์ประเมินตนเองถึงร้อยละ 60 แล้ว (บันทึกเป็นผ่าน)'
              : 'ติ๊กหัวข้อที่คำตอบของคุณครอบคลุม แล้วกดบันทึกผลการประเมิน'}
          </span>
          <Button
            type="button"
            variant="success"
            size="sm"
            onClick={() => onSaveSelfCheck(currentScore, maxScore)}
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>บันทึกผลประเมินตนเอง ({currentScore}/{maxScore})</span>
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
