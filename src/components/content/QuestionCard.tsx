import { Bookmark, CheckCircle2, Flag, Sparkles, XCircle } from 'lucide-react';
import type { Question } from '@/packs/schema';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { LawCitationBox, LawReviewBadge } from './LawCitationBox';
import { renderInlineMarkdown } from './inlineMarkdown';
import { MarkdownRenderer } from './MarkdownRenderer';

interface QuestionCardProps {
  question: Question;
  questionNumber: number;
  totalQuestions: number;
  topicName?: string;
  selectedAnswer?: number;
  showAnswer: boolean;
  onSelectAnswer?: (index: number) => void;
  isBookmarked?: boolean;
  onToggleBookmark?: () => void;
  isFlagged?: boolean;
  onToggleFlag?: () => void;
}

const difficultyLabel: Record<Question['difficulty'], string> = {
  1: 'ระดับพื้นฐาน',
  2: 'ระดับกลาง',
  3: 'ระดับท้าทาย',
};

export function QuestionCard({
  question,
  questionNumber,
  totalQuestions,
  topicName,
  selectedAnswer,
  showAnswer,
  onSelectAnswer,
  isBookmarked,
  onToggleBookmark,
  isFlagged,
  onToggleFlag,
}: QuestionCardProps) {
  const isCorrect = selectedAnswer === question.answer;
  const hasLawRef = question.subject === 'civics' || question.tags.includes('กฎหมาย');
  const isGenerated = question.id.startsWith('gen-');

  return (
    <article className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
            ข้อที่ {questionNumber} / {totalQuestions}
          </span>
          {topicName && <Badge variant="secondary">{topicName}</Badge>}
          <Badge variant="outline">{difficultyLabel[question.difficulty]}</Badge>
          {isGenerated && (
            <Badge variant="secondary" className="gap-1">
              <Sparkles className="h-3 w-3 text-accent" aria-hidden="true" />
              โจทย์สุ่มอัตโนมัติ
            </Badge>
          )}
          <LawReviewBadge reviewStatus={question.reviewStatus} hasLawReference={hasLawRef} />
        </div>

        <div className="flex items-center gap-1.5">
          {onToggleFlag && (
            <Button
              type="button"
              variant={isFlagged ? 'secondary' : 'ghost'}
              size="sm"
              onClick={onToggleFlag}
              aria-pressed={isFlagged}
              className={cn(isFlagged && 'border border-warning/40 bg-warning/15 text-warning')}
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isFlagged ? 'ปักธงไว้แล้ว' : 'ปักธงข้อนี้'}</span>
            </Button>
          )}
          {onToggleBookmark && !isGenerated && (
            <Button
              type="button"
              variant={isBookmarked ? 'secondary' : 'ghost'}
              size="sm"
              onClick={onToggleBookmark}
              aria-pressed={isBookmarked}
              aria-label={isBookmarked ? 'ยกเลิกการบันทึกข้อนี้' : 'บันทึกข้อนี้ไว้ทบทวน'}
            >
              <Bookmark
                className={cn('h-3.5 w-3.5', isBookmarked && 'fill-current text-accent')}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{isBookmarked ? 'บันทึกแล้ว' : 'บันทึก'}</span>
            </Button>
          )}
        </div>
      </div>

      <div className="mb-5 text-base font-medium text-foreground">
        <MarkdownRenderer content={question.stem} />
      </div>

      {question.figureSvg && (
        <div
          className="mb-5 flex justify-center overflow-x-auto rounded-xl border border-border bg-secondary/30 p-4 text-foreground [&_svg]:max-w-full"
          dangerouslySetInnerHTML={{ __html: question.figureSvg }}
        />
      )}

      <div
        role="radiogroup"
        aria-label={`ตัวเลือกสำหรับข้อที่ ${questionNumber}`}
        className="space-y-2.5"
      >
        {question.choices.map((choiceText, idx) => {
          const isSelected = selectedAnswer === idx;
          const isRightChoice = idx === question.answer;

          let stateStyle =
            'border-border bg-card hover:border-primary/50 hover:bg-secondary/40 text-foreground';
          if (showAnswer) {
            if (isRightChoice) {
              stateStyle = 'border-success bg-success/10 text-foreground';
            } else if (isSelected && !isRightChoice) {
              stateStyle = 'border-destructive bg-destructive/10 text-foreground';
            } else {
              stateStyle = 'border-border/70 bg-muted/30 text-muted-foreground';
            }
          } else if (isSelected) {
            stateStyle = 'border-primary bg-primary/10 text-foreground ring-1 ring-primary';
          }

          return (
            <button
              key={idx}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={showAnswer && !onSelectAnswer}
              onClick={() => onSelectAnswer?.(idx)}
              className={cn(
                'flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-all',
                stateStyle,
                showAnswer && 'cursor-default',
              )}
            >
              <span
                className={cn(
                  'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                  showAnswer && isRightChoice
                    ? 'border-success bg-success text-success-foreground'
                    : showAnswer && isSelected && !isRightChoice
                      ? 'border-destructive bg-destructive text-destructive-foreground'
                      : isSelected
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-muted text-foreground',
                )}
              >
                ({idx + 1})
              </span>
              <span className="thai-prose min-w-0 flex-1 break-words pt-0.5 text-sm sm:text-base">
                {renderInlineMarkdown(choiceText)}
              </span>
              {showAnswer && isRightChoice && (
                <CheckCircle2
                  className="mt-1 h-5 w-5 shrink-0 text-success"
                  aria-label="คำตอบที่ถูกต้อง"
                />
              )}
              {showAnswer && isSelected && !isRightChoice && (
                <XCircle
                  className="mt-1 h-5 w-5 shrink-0 text-destructive"
                  aria-label="คำตอบที่เลือกไม่ถูกต้อง"
                />
              )}
            </button>
          );
        })}
      </div>

      {showAnswer && (
        <div className="mt-5 space-y-3 rounded-xl border border-border bg-secondary/45 p-4">
          <div className="flex flex-wrap items-center gap-2">
            {selectedAnswer !== undefined ? (
              isCorrect ? (
                <Badge variant="success">ตอบถูกต้อง</Badge>
              ) : (
                <Badge variant="destructive">ตอบไม่ถูกต้อง</Badge>
              )
            ) : (
              <Badge variant="outline">ยังไม่ได้เลือกคำตอบ</Badge>
            )}
            <span className="min-w-0 break-words text-sm font-semibold text-foreground">
              เฉลย: ({question.answer + 1}){' '}
              {renderInlineMarkdown(question.choices[question.answer] ?? '')}
            </span>
          </div>

          <div className="space-y-1">
            <div className="text-xs font-semibold text-primary">คำอธิบายเหตุผล:</div>
            <MarkdownRenderer content={question.explanation} />
          </div>

          <LawCitationBox
            references={question.references}
            reviewStatus={question.reviewStatus}
          />
        </div>
      )}
    </article>
  );
}
