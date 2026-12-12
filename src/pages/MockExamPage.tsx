import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  Grid,
  Keyboard,
  LogOut,
  Pause,
  Play,
  Send,
  Share2,
} from 'lucide-react';
import { useActiveExamPack } from '@/hooks/useExamPack';
import {
  getMockExamById,
  recordQuestionAttempt,
  saveMockExamSession,
} from '@/db/repository';
import type { MockExamSessionRecord } from '@/db/database';
import { scoreMockExam } from '@/engine/scoring';
import { PassageGroupCard } from '@/components/content/PassageGroupCard';
import { QuestionCard } from '@/components/content/QuestionCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { cn, formatDuration } from '@/lib/utils';

export function MockExamPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { pack, isLoading: packLoading, error: packError } = useActiveExamPack();

  const [session, setSession] = useState<MockExamSessionRecord | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [paused, setPaused] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const sessionRef = useRef<MockExamSessionRecord | null>(null);
  sessionRef.current = session;
  const submittedRef = useRef<boolean>(false);
  const itemEnteredAtRef = useRef<number>(Date.now());

  useEffect(() => {
    if (!sessionId) return;
    setLoadingSession(true);
    getMockExamById(sessionId).then((rec) => {
      if (rec?.status === 'completed') {
        navigate(`/mock/result/${rec.id}`, { replace: true });
        return;
      }
      setSession(rec ?? null);
      itemEnteredAtRef.current = Date.now();
      setLoadingSession(false);
    });
  }, [sessionId, navigate]);

  // Guard against accidental tab close or reload during an active exam
  const activeSessionId = session?.id;
  const activeSessionStatus = session?.status;

  useEffect(() => {
    if (!activeSessionId || activeSessionStatus !== 'in-progress') return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (sessionRef.current && sessionRef.current.status === 'in-progress') {
        void saveMockExamSession(sessionRef.current);
      }
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (!submittedRef.current && sessionRef.current && sessionRef.current.status === 'in-progress') {
        void saveMockExamSession(sessionRef.current);
      }
    };
  }, [activeSessionId, activeSessionStatus]);

  const flushCurrentItemTime = useCallback(
    (prev: MockExamSessionRecord): MockExamSessionRecord => {
      const qId = prev.questionIds[prev.currentIndex];
      if (!qId) return prev;
      const delta = Math.max(0, Date.now() - itemEnteredAtRef.current);
      itemEnteredAtRef.current = Date.now();
      return {
        ...prev,
        itemTimeSpentMs: {
          ...prev.itemTimeSpentMs,
          [qId]: (prev.itemTimeSpentMs[qId] ?? 0) + delta,
        },
      };
    },
    [],
  );

  const submitExam = useCallback(async () => {
    const rawCurrent = sessionRef.current;
    if (!rawCurrent || !pack || submitting || submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);

    const current = flushCurrentItemTime(rawCurrent);
    const exam =
      pack.blueprint.exams.find((e) => e.id === current.examId) ?? pack.blueprint.exams[0]!;
    const level =
      pack.blueprint.levels.find((l) => l.id === current.levelId) ?? pack.blueprint.levels[0]!;

    const elapsedSeconds = Math.max(1, current.durationSeconds - current.remainingSeconds);
    const result = scoreMockExam(
      pack,
      exam,
      level,
      current.questionIds,
      current.answers,
      elapsedSeconds,
    );
    const now = Date.now();

    const completedSession: MockExamSessionRecord = {
      ...current,
      status: 'completed',
      updatedAt: now,
      completedAt: now,
      result,
    };

    sessionRef.current = completedSession;
    await saveMockExamSession(completedSession);

    for (const qId of current.questionIds) {
      const selected = current.answers[qId];
      const question = pack.questionsById[qId];
      if (selected === undefined || !question) continue;
      await recordQuestionAttempt({
        packId: pack.manifest.id,
        questionId: question.id,
        subjectId: question.subject,
        topicId: question.topic,
        selectedAnswer: selected,
        isCorrect: selected === question.answer,
        timeSpentMs: current.itemTimeSpentMs[qId] ?? 0,
        mode: 'mock',
      });
    }

    navigate(`/mock/result/${completedSession.id}`, { replace: true });
  }, [pack, navigate, submitting, flushCurrentItemTime]);

  // Countdown timer with auto-save
  useEffect(() => {
    if (!activeSessionId || activeSessionStatus !== 'in-progress' || paused) return;

    const timer = window.setInterval(() => {
      setSession((prev) => {
        if (!prev || prev.status !== 'in-progress') return prev;
        const nextRemaining = Math.max(0, prev.remainingSeconds - 1);
        const updated: MockExamSessionRecord = {
          ...prev,
          remainingSeconds: nextRemaining,
          updatedAt: Date.now(),
        };
        if (nextRemaining % 10 === 0 || nextRemaining === 0) {
          void saveMockExamSession(updated);
        }
        return updated;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [activeSessionId, activeSessionStatus, paused]);

  // Auto-submit on timeout
  useEffect(() => {
    if (
      session &&
      session.status === 'in-progress' &&
      session.remainingSeconds === 0 &&
      !submitting
    ) {
      void submitExam();
    }
  }, [session, submitting, submitExam]);

  const updateSession = useCallback(
    (updater: (prev: MockExamSessionRecord) => MockExamSessionRecord) => {
      setSession((prev) => {
        if (!prev) return prev;
        const next = updater({ ...prev, updatedAt: Date.now() });
        void saveMockExamSession(next);
        return next;
      });
    },
    [],
  );

  const handleSelectAnswer = useCallback(
    (choiceIdx: number) => {
      updateSession((prev) => {
        const qId = prev.questionIds[prev.currentIndex];
        if (!qId) return prev;
        return {
          ...prev,
          answers: { ...prev.answers, [qId]: choiceIdx },
        };
      });
    },
    [updateSession],
  );

  const handleToggleFlag = useCallback(() => {
    updateSession((prev) => {
      const qId = prev.questionIds[prev.currentIndex];
      if (!qId) return prev;
      const exists = prev.flaggedIds.includes(qId);
      return {
        ...prev,
        flaggedIds: exists
          ? prev.flaggedIds.filter((id) => id !== qId)
          : [...prev.flaggedIds, qId],
      };
    });
  }, [updateSession]);

  const handleGoToIndex = useCallback(
    (index: number) => {
      updateSession((prev) => {
        const flushed = flushCurrentItemTime(prev);
        return {
          ...flushed,
          currentIndex: Math.max(0, Math.min(flushed.questionIds.length - 1, index)),
        };
      });
    },
    [updateSession, flushCurrentItemTime],
  );

  // Keyboard shortcuts: 1-4 select choice, F flag, Left/Right navigate
  useEffect(() => {
    if (!activeSessionId || paused || confirmSubmitOpen || confirmExitOpen || navOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        handleSelectAnswer(Number(e.key) - 1);
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        handleToggleFlag();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const cur = sessionRef.current?.currentIndex ?? 0;
        handleGoToIndex(cur + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const cur = sessionRef.current?.currentIndex ?? 0;
        handleGoToIndex(cur - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeSessionId,
    paused,
    confirmSubmitOpen,
    confirmExitOpen,
    navOpen,
    handleSelectAnswer,
    handleToggleFlag,
    handleGoToIndex,
  ]);

  const flaggedSet = useMemo(() => new Set(session?.flaggedIds ?? []), [session?.flaggedIds]);

  if (packLoading || loadingSession) return <LoadingState message="กำลังเตรียมห้องสอบจำลอง..." />;
  if (packError || !pack || !session) {
    return (
      <ErrorState
        title="ไม่พบชุดข้อสอบจำลอง"
        message={packError ?? 'ไม่พบข้อมูลการสอบตามรหัสที่ระบุ'}
        action={
          <Button asChild>
            <Link to="/mock">กลับหน้าจำลองสอบ</Link>
          </Button>
        }
      />
    );
  }

  const exam = pack.blueprint.exams.find((e) => e.id === session.examId);
  const currentQId = session.questionIds[session.currentIndex];
  const currentQuestion = currentQId ? pack.questionsById[currentQId] : undefined;
  if (!currentQuestion) return <ErrorState message="ไม่พบข้อสอบข้อนี้" />;

  const passageGroup = currentQuestion.passageGroupId
    ? pack.passagesById[currentQuestion.passageGroupId]
    : undefined;
  const currentSubject = pack.manifest.subjects.find((s) => s.id === currentQuestion.subject);
  const currentTopic = currentSubject?.topics.find((t) => t.id === currentQuestion.topic);

  const answeredCount = Object.keys(session.answers).length;
  const unansweredCount = session.questionIds.length - answeredCount;
  const isLowTime = session.remainingSeconds <= 300;

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#/mock/share?pack=${session.packId}&exam=${session.examId}&seed=${session.seed}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 2500);
    } catch {
      // Fallback ignored if clipboard unavailable
    }
  };

  const handleExitTemporarily = async () => {
    if (sessionRef.current) {
      await saveMockExamSession(flushCurrentItemTime(sessionRef.current));
    }
    setConfirmExitOpen(false);
    navigate('/mock');
  };

  return (
    <div className="space-y-5">
      {/* Distraction-Free Focus Mode Exam Control Bar */}
      <div className="sticky top-2 z-30 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-border bg-card/95 p-3 shadow-md backdrop-blur">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setConfirmExitOpen(true)}
            aria-label="ออกจากห้องสอบชั่วคราว"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">ออกชั่วคราว</span>
          </Button>
          <Badge variant="default">{exam?.shortName ?? 'จำลองสอบ'}</Badge>
          {currentSubject && <Badge variant="secondary">{currentSubject.shortName}</Badge>}
          <span className="text-xs text-muted-foreground">
            ตอบแล้ว {answeredCount}/{session.questionIds.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="timer"
            aria-live="off"
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-sm font-bold tabular-nums',
              isLowTime
                ? 'border-destructive/50 bg-destructive/10 text-destructive'
                : 'border-border bg-secondary/50 text-foreground',
            )}
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
            <span>{formatDuration(session.remainingSeconds)}</span>
          </div>

          {session.timerMode === 'pauseable' && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              <span className="hidden sm:inline">{paused ? 'ทำต่อ' : 'พักเวลา'}</span>
            </Button>
          )}

          <Button type="button" variant="outline" size="sm" onClick={() => setNavOpen(true)}>
            <Grid className="h-4 w-4" />
            <span>กระดาษคำตอบ</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleCopyShareLink()}
            title={`Seed: ${session.seed}`}
          >
            <Share2 className="h-4 w-4" />
            <span className="hidden md:inline">
              {copiedNotice ? 'คัดลอกลิงก์แล้ว!' : `แชร์ Seed ${session.seed}`}
            </span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant="success"
            onClick={() => setConfirmSubmitOpen(true)}
          >
            <Send className="h-4 w-4" />
            <span>ส่งคำตอบ</span>
          </Button>
        </div>
      </div>

      {paused ? (
        <Card className="mx-auto max-w-lg text-center">
          <CardHeader>
            <CardTitle>หยุดพักเวลาชั่วคราว</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              ระบบซ่อนโจทย์ชั่วคราวและหยุดเวลาไว้ที่ {formatDuration(session.remainingSeconds)}
            </p>
            <Button
              type="button"
              onClick={() => {
                itemEnteredAtRef.current = Date.now();
                setPaused(false);
              }}
            >
              <Play className="h-4 w-4" />
              <span>กลับเข้าสู่ห้องสอบ</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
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
              questionNumber={session.currentIndex + 1}
              totalQuestions={session.questionIds.length}
              topicName={currentTopic?.name}
              selectedAnswer={session.answers[currentQuestion.id]}
              showAnswer={false}
              onSelectAnswer={handleSelectAnswer}
              isFlagged={flaggedSet.has(currentQuestion.id)}
              onToggleFlag={handleToggleFlag}
            />

            <div className="flex items-center justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={session.currentIndex === 0}
                onClick={() => handleGoToIndex(session.currentIndex - 1)}
              >
                <ArrowLeft className="h-4 w-4" />
                <span>ข้อก่อนหน้า</span>
              </Button>

              {session.currentIndex < session.questionIds.length - 1 ? (
                <Button type="button" onClick={() => handleGoToIndex(session.currentIndex + 1)}>
                  <span>ข้อถัดไป</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="success"
                  onClick={() => setConfirmSubmitOpen(true)}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>ตรวจทานและส่งคำตอบ</span>
                </Button>
              )}
            </div>

            <div className="hidden items-center justify-center gap-2 text-xs text-muted-foreground sm:flex">
              <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
              <span>คีย์ลัดห้องสอบ: กด 1–4 เลือกคำตอบ • กด F ปักธงข้อนี้ • กด ← / → เปลี่ยนข้อ</span>
            </div>
          </div>
        </div>
      )}

      {/* Question Navigator Dialog */}
      <Dialog open={navOpen} onOpenChange={setNavOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>กระดาษคำตอบและนำทางข้อสอบ</DialogTitle>
            <DialogDescription>
              ตอบแล้ว {answeredCount} ข้อ • ยังไม่ได้ตอบ {unansweredCount} ข้อ • ปักธงทบทวน{' '}
              {session.flaggedIds.length} ข้อ
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-primary" /> ตอบแล้ว
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border border-border bg-card" /> ยังไม่ได้ตอบ
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Flag className="h-3 w-3 text-warning" /> ปักธงไว้
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
            {session.questionIds.map((qId, idx) => {
              const answered = session.answers[qId] !== undefined;
              const flagged = flaggedSet.has(qId);
              const isCurrent = idx === session.currentIndex;

              return (
                <button
                  key={qId}
                  type="button"
                  onClick={() => {
                    handleGoToIndex(idx);
                    setNavOpen(false);
                  }}
                  className={cn(
                    'relative flex h-10 items-center justify-center rounded-lg border text-xs font-semibold transition-colors',
                    isCurrent && 'ring-2 ring-accent ring-offset-1',
                    answered
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-foreground hover:bg-secondary',
                  )}
                >
                  {idx + 1}
                  {flagged && (
                    <span
                      className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-warning"
                      aria-label="ปักธงไว้"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirm Submit */}
      <Dialog open={confirmSubmitOpen} onOpenChange={setConfirmSubmitOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ยืนยันการส่งคำตอบ</DialogTitle>
            <DialogDescription>
              คุณตอบข้อสอบไปแล้ว {answeredCount} จากทั้งหมด {session.questionIds.length} ข้อ
              {unansweredCount > 0 && ` (ยังมีข้อที่ไม่ได้ตอบ ${unansweredCount} ข้อ)`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmSubmitOpen(false)}>
              กลับไปตรวจทาน
            </Button>
            <Button
              type="button"
              variant="success"
              disabled={submitting}
              onClick={() => void submitExam()}
            >
              {submitting ? 'กำลังตรวจคะแนน...' : 'ยืนยันส่งคำตอบ'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Temporary Exit Guard */}
      <Dialog open={confirmExitOpen} onOpenChange={setConfirmExitOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ออกจากห้องสอบชั่วคราวหรือไม่?</DialogTitle>
            <DialogDescription>
              คำตอบและเวลาที่เหลือของคุณถูกบันทึกไว้ในเครื่องเรียบร้อยแล้ว คุณสามารถกลับมาทำต่อจากหน้าจำลองสอบได้ทุกเมื่อ
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmExitOpen(false)}>
              ทำข้อสอบต่อ
            </Button>
            <Button type="button" onClick={() => void handleExitTemporarily()}>
              บันทึกและออกชั่วคราว
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
