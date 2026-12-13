import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, ArrowRight, CheckCircle2, Keyboard, RotateCcw, Sparkles } from 'lucide-react';
import { useActiveExamPack } from '@/hooks/useExamPack';
import {
  getActiveMistakes,
  getPackBookmarks,
  recordQuestionAttempt,
  toggleBookmark,
} from '@/db/repository';
import { selectQuestionsForPractice } from '@/engine/blueprintSampler';
import { generateProceduralQuestions, type GeneratorKind } from '@/engine/generators';
import type { DifficultyLevel } from '@/packs/schema';
import { useAppStore } from '@/store/useAppStore';
import { PassageGroupCard } from '@/components/content/PassageGroupCard';
import { QuestionCard } from '@/components/content/QuestionCard';
import { WrittenRubricCard } from '@/components/content/WrittenRubricCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { cn, formatPercent } from '@/lib/utils';

export function PracticeSessionPage() {
  const { pack, isLoading, error } = useActiveExamPack();
  const [searchParams, setSearchParams] = useSearchParams();
  const verifiedOnly = useAppStore((s) => s.verifiedOnlyPractice);

  const packId = pack?.manifest.id ?? 'pak-kor';
  const subjectId = searchParams.get('subject') ?? undefined;
  const topicId = searchParams.get('topic') ?? undefined;
  const tagPattern = searchParams.get('tagPattern') ?? undefined;
  const formatFilter = searchParams.get('format') as 'essay' | 'practical' | null;
  const mode = searchParams.get('mode') ?? undefined;
  const generatorParam = searchParams.get('generator') as GeneratorKind | null;
  const diffParam = searchParams.get('difficulty');
  const difficulty = diffParam ? (Number(diffParam) as DifficultyLevel) : undefined;
  const limitParam = searchParams.get('limit') ?? searchParams.get('count');
  const limit = limitParam ? Math.max(1, Number(limitParam)) : undefined;

  const [writtenResults, setWrittenResults] = useState<
    Record<string, { selfScore: number; maxSelfScore: number }>
  >({});

  const [genSeed, setGenSeed] = useState<number>(() => {
    const s = Number(searchParams.get('seed'));
    return Number.isFinite(s) && s > 0 ? s : Math.floor(Date.now() % 100000);
  });

  const mistakes = useLiveQuery(() => getActiveMistakes(packId), [packId], []);
  const bookmarks = useLiveQuery(() => getPackBookmarks(packId), [packId], []);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState(false);
  const [capturedModeIds, setCapturedModeIds] = useState<string[] | null>(null);
  const itemShownAtRef = useRef<number>(Date.now());

  const sessionKey = `${packId}|${subjectId ?? ''}|${topicId ?? ''}|${tagPattern ?? ''}|${mode ?? ''}|${generatorParam ?? ''}|${diffParam ?? ''}|${limitParam ?? ''}|${formatFilter ?? ''}`;
  useEffect(() => {
    setCurrentIndex(0);
    setAnswers({});
    setFinished(false);
    setCapturedModeIds(null);
    setWrittenResults({});
    itemShownAtRef.current = Date.now();
  }, [sessionKey]);

  if (mode === 'mistakes' && capturedModeIds === null && mistakes.length > 0) {
    setCapturedModeIds(mistakes.map((m) => m.questionId));
  } else if (mode === 'bookmarks' && capturedModeIds === null && bookmarks.length > 0) {
    setCapturedModeIds(bookmarks.map((b) => b.questionId));
  }

  const questions = useMemo(() => {
    if (generatorParam) {
      return generateProceduralQuestions({
        kind: generatorParam,
        seed: genSeed,
        count: limit ?? 10,
        difficulty,
      });
    }
    if (!pack) return [];
    if (mode === 'mistakes') {
      const ids = capturedModeIds ?? mistakes.map((m) => m.questionId);
      return selectQuestionsForPractice(pack, { questionIds: ids, verifiedOnly, limit });
    }
    if (mode === 'bookmarks') {
      const ids = capturedModeIds ?? bookmarks.map((b) => b.questionId);
      return selectQuestionsForPractice(pack, { questionIds: ids, verifiedOnly, limit });
    }
    return selectQuestionsForPractice(pack, {
      subject: subjectId,
      topic: topicId,
      tagPattern,
      difficulty,
      verifiedOnly,
      limit,
    });
  }, [
    generatorParam,
    genSeed,
    limit,
    difficulty,
    pack,
    mode,
    capturedModeIds,
    mistakes,
    bookmarks,
    subjectId,
    topicId,
    tagPattern,
    verifiedOnly,
  ]);

  const writtenItems = useMemo(() => {
    if (mode !== 'written' || !pack) return [];
    return pack.writtenQuestions.filter((w) => {
      if (formatFilter && w.formatKind !== formatFilter) return false;
      if (subjectId && w.subject !== subjectId) return false;
      if (topicId && w.topic !== topicId) return false;
      return true;
    });
  }, [mode, pack, formatFilter, subjectId, topicId]);

  const bookmarkedSet = useMemo(() => new Set(bookmarks.map((b) => b.questionId)), [bookmarks]);

  const safeIndex = Math.min(currentIndex, Math.max(0, questions.length - 1));
  const currentQuestion = questions[safeIndex];
  const selectedAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;
  const isAnswered = selectedAnswer !== undefined;

  useEffect(() => {
    itemShownAtRef.current = Date.now();
  }, [safeIndex, genSeed]);

  const handleSelectAnswer = useCallback(
    async (choiceIdx: number) => {
      if (!currentQuestion || !pack || isAnswered) return;
      const elapsed = Math.max(0, Date.now() - itemShownAtRef.current);
      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: choiceIdx }));
      await recordQuestionAttempt({
        packId: pack.manifest.id,
        questionId: currentQuestion.id,
        subjectId: currentQuestion.subject,
        topicId: currentQuestion.topic,
        taxonomyTag: currentQuestion.taxonomyTag,
        selectedAnswer: choiceIdx,
        isCorrect: choiceIdx === currentQuestion.answer,
        timeSpentMs: elapsed,
        mode: generatorParam ? 'generator' : 'practice',
      });
    },
    [currentQuestion, pack, isAnswered, generatorParam],
  );

  const handleToggleBookmark = useCallback(async () => {
    if (!currentQuestion || !pack || currentQuestion.id.startsWith('gen-')) return;
    await toggleBookmark({
      packId: pack.manifest.id,
      questionId: currentQuestion.id,
      subjectId: currentQuestion.subject,
      topicId: currentQuestion.topic,
    });
  }, [currentQuestion, pack]);

  // Keyboard shortcuts: 1-4 select choice, F bookmark, Left/Right navigate
  useEffect(() => {
    if (finished || questions.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (['1', '2', '3', '4'].includes(e.key) && !isAnswered) {
        e.preventDefault();
        void handleSelectAnswer(Number(e.key) - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentIndex((i) => Math.max(0, i - 1));
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        void handleToggleBookmark();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, questions.length, isAnswered, handleSelectAnswer, handleToggleBookmark]);

  if (isLoading) return <LoadingState message="กำลังเตรียมชุดข้อสอบ..." />;
  if (error || !pack) return <ErrorState message={error ?? 'ไม่พบข้อมูลชุดข้อสอบ'} />;

  // Written / Practical Self-Check Rubric Mode
  if (mode === 'written') {
    if (writtenItems.length === 0) {
      return (
        <EmptyState
          title="ไม่พบข้อสอบอัตนัยหรือปฏิบัติการในชุดนี้"
          description="เลือกชุดข้อสอบ ภาค ข. คอมพิวเตอร์ หรือปรับตัวกรองใหม่"
          action={
            <Button asChild>
              <Link to="/practice">กลับหน้าฝึกทำโจทย์</Link>
            </Button>
          }
        />
      );
    }

    const wIdx = Math.min(currentIndex, writtenItems.length - 1);
    const currentWritten = writtenItems[wIdx]!;
    const completedWrittenCount = Object.keys(writtenResults).length;

    const handleSaveWritten = async (selfScore: number, maxSelfScore: number) => {
      const elapsed = Math.max(0, Date.now() - itemShownAtRef.current);
      setWrittenResults((prev) => ({
        ...prev,
        [currentWritten.id]: { selfScore, maxSelfScore },
      }));
      await recordQuestionAttempt({
        packId: pack.manifest.id,
        questionId: currentWritten.id,
        subjectId: currentWritten.subject,
        topicId: currentWritten.topic,
        taxonomyTag: currentWritten.taxonomyTag,
        selectedAnswer: -1,
        isCorrect: maxSelfScore > 0 ? selfScore / maxSelfScore >= 0.6 : false,
        selfScore,
        maxSelfScore,
        timeSpentMs: elapsed,
        mode: 'written-self-check',
      });
    };

    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button asChild variant="ghost" size="sm">
            <Link to="/practice">
              <ArrowLeft className="h-4 w-4" />
              <span>กลับหน้าฝึกทำโจทย์</span>
            </Link>
          </Button>
          <Badge variant="secondary">
            ประเมินตนเองแล้ว {completedWrittenCount} / {writtenItems.length} ข้อ
          </Badge>
        </div>

        <Progress
          value={((wIdx + 1) / writtenItems.length) * 100}
          aria-label="ความคืบหน้าการฝึกอัตนัยและปฏิบัติการ"
        />

        <WrittenRubricCard
          key={currentWritten.id}
          question={currentWritten}
          questionNumber={wIdx + 1}
          totalQuestions={writtenItems.length}
          savedResult={writtenResults[currentWritten.id]}
          onSaveSelfCheck={(s, m) => void handleSaveWritten(s, m)}
        />

        <div className="flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={wIdx === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>ข้อก่อนหน้า</span>
          </Button>
          {wIdx < writtenItems.length - 1 ? (
            <Button
              type="button"
              onClick={() => setCurrentIndex((i) => Math.min(writtenItems.length - 1, i + 1))}
            >
              <span>ข้อถัดไป</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button asChild variant="success">
              <Link to="/practice">
                <CheckCircle2 className="h-4 w-4" />
                <span>เสร็จสิ้นการฝึกอัตนัย</span>
              </Link>
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (questions.length === 0 || !currentQuestion) {
    return (
      <EmptyState
        title="ไม่พบข้อสอบตามเงื่อนไขที่เลือก"
        description={
          verifiedOnly
            ? 'คุณเปิดใช้งานตัวกรอง "แสดงเฉพาะข้อที่ตรวจสอบแล้ว" อยู่ จึงซ่อนข้อกฎหมายที่ยังรอตรวจสอบ'
            : 'ยังไม่มีข้อสอบที่ตรงกับตัวกรองนี้'
        }
        action={
          <Button asChild>
            <Link to="/practice">กลับหน้าฝึกทำโจทย์</Link>
          </Button>
        }
      />
    );
  }

  const passageGroup = currentQuestion.passageGroupId
    ? pack.passagesById[currentQuestion.passageGroupId]
    : undefined;
  const topicName = pack.manifest.subjects
    .flatMap((s) => s.topics)
    .find((t) => t.id === currentQuestion.topic)?.name;

  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.filter((q) => answers[q.id] === q.answer).length;

  const handleNextProceduralBatch = () => {
    const nextSeed = Math.floor(Math.random() * 900000) + 100000;
    setGenSeed(nextSeed);
    setAnswers({});
    setCurrentIndex(0);
    setFinished(false);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('seed', String(nextSeed));
    setSearchParams(nextParams, { replace: true });
  };

  if (finished) {
    const pct = questions.length > 0 ? (correctCount / questions.length) * 100 : 0;
    return (
      <Card className="mx-auto max-w-xl">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-success/15 text-success">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <CardTitle className="text-2xl">สรุปผลการฝึกทำโจทย์</CardTitle>
          <CardDescription>
            ทำเสร็จสิ้น {answeredCount} จาก {questions.length} ข้อ
            {generatorParam ? ` (Seed: ${genSeed})` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl border border-border bg-secondary/40 p-4">
              <div className="text-xs text-muted-foreground">ตอบถูกต้อง</div>
              <div className="text-2xl font-bold text-success">
                {correctCount} / {questions.length}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-secondary/40 p-4">
              <div className="text-xs text-muted-foreground">ความแม่นยำ</div>
              <div className="text-2xl font-bold text-primary">{formatPercent(pct)}</div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            {generatorParam ? (
              <Button type="button" className="flex-1" onClick={handleNextProceduralBatch}>
                <Sparkles className="h-4 w-4" />
                <span>สุ่มชุดโจทย์ใหม่</span>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setAnswers({});
                  setCurrentIndex(0);
                  setFinished(false);
                }}
              >
                <RotateCcw className="h-4 w-4" />
                <span>ฝึกชุดนี้อีกครั้ง</span>
              </Button>
            )}
            <Button asChild variant="outline" className="flex-1">
              <Link to="/practice">กลับไปเลือกหัวข้ออื่น</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link to="/practice">
            <ArrowLeft className="h-4 w-4" />
            <span>กลับหน้าฝึกทำโจทย์</span>
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {generatorParam && <Badge variant="warning">Seed: {genSeed}</Badge>}
          <Badge variant="secondary">
            ตอบแล้ว {answeredCount}/{questions.length}
          </Badge>
          <Badge variant="success">ถูก {correctCount} ข้อ</Badge>
        </div>
      </div>

      <Progress
        value={((safeIndex + 1) / questions.length) * 100}
        aria-label="ความคืบหน้าการฝึกทำโจทย์"
      />

      <div
        className={cn(
          'grid gap-6',
          passageGroup ? 'lg:grid-cols-12 lg:items-start' : 'mx-auto max-w-3xl',
        )}
      >
        {passageGroup && (
          <div className="lg:sticky lg:top-20 lg:col-span-5">
            <PassageGroupCard group={passageGroup} />
          </div>
        )}

        <div className={cn('space-y-4', passageGroup && 'lg:col-span-7')}>
          <QuestionCard
            question={currentQuestion}
            questionNumber={safeIndex + 1}
            totalQuestions={questions.length}
            topicName={topicName}
            selectedAnswer={selectedAnswer}
            showAnswer={isAnswered}
            onSelectAnswer={isAnswered ? undefined : (idx) => void handleSelectAnswer(idx)}
            isBookmarked={bookmarkedSet.has(currentQuestion.id)}
            onToggleBookmark={handleToggleBookmark}
          />

          <div className="flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={safeIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>ข้อก่อนหน้า</span>
            </Button>

            {safeIndex < questions.length - 1 ? (
              <Button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
              >
                <span>ข้อถัดไป</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button type="button" variant="success" onClick={() => setFinished(true)}>
                <CheckCircle2 className="h-4 w-4" />
                <span>สรุปผลการฝึก</span>
              </Button>
            )}
          </div>

          <div className="hidden items-center justify-center gap-2 text-xs text-muted-foreground sm:flex">
            <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
            <span>คีย์ลัด: กด 1–4 เลือกคำตอบ • กด F บันทึกข้อนี้ • กด ← / → เปลี่ยนข้อ</span>
          </div>
        </div>
      </div>
    </div>
  );
}
