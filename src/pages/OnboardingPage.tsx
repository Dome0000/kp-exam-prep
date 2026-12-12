import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  Sparkles,
} from 'lucide-react';
import { useActiveExamPack } from '@/hooks/useExamPack';
import { sampleExamByBlueprint } from '@/engine/blueprintSampler';
import { scoreMockExam } from '@/engine/scoring';
import { recordQuestionAttempt } from '@/db/repository';
import { useAppStore } from '@/store/useAppStore';
import { PassageGroupCard } from '@/components/content/PassageGroupCard';
import { QuestionCard } from '@/components/content/QuestionCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { cn, formatPercent } from '@/lib/utils';

type Step = 'welcome' | 'placement' | 'summary';

function defaultTargetDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 90);
  return d.toISOString().slice(0, 10);
}

export function OnboardingPage() {
  const navigate = useNavigate();
  const { pack, selectedLevel, isLoading, error } = useActiveExamPack();
  const setSelectedLevel = useAppStore((s) => s.setSelectedLevel);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);

  const [step, setStep] = useState<Step>('welcome');
  const [targetDate, setTargetDate] = useState<string>(defaultTargetDate);
  const [dailyGoal, setDailyGoal] = useState<number>(15);

  // Placement test state
  const [placementIds, setPlacementIds] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [itemStartAt, setItemStartAt] = useState<number>(() => Date.now());
  const [startedAt, setStartedAt] = useState<number>(() => Date.now());
  const [submitting, setSubmitting] = useState(false);

  const placementSpec = useMemo(
    () => pack?.blueprint.exams.find((e) => e.category === 'placement') ?? pack?.blueprint.exams[0],
    [pack],
  );

  if (isLoading) return <LoadingState message="กำลังเตรียมชุดข้อสอบ..." />;
  if (error || !pack || !selectedLevel) {
    return <ErrorState message={error ?? 'ไม่พบข้อมูลชุดข้อสอบ'} />;
  }

  const handleStartPlacement = () => {
    if (!placementSpec) {
      completeOnboarding({ targetExamDate: targetDate || null, dailyGoalItems: dailyGoal });
      navigate('/dashboard');
      return;
    }
    const ids = sampleExamByBlueprint(pack, placementSpec, 2569);
    setPlacementIds(ids);
    setCurrentIndex(0);
    setAnswers({});
    const now = Date.now();
    setStartedAt(now);
    setItemStartAt(now);
    setStep('placement');
  };

  const handleSkipToDashboard = () => {
    completeOnboarding({ targetExamDate: targetDate || null, dailyGoalItems: dailyGoal });
    navigate('/dashboard');
  };

  const handleSelectPlacementAnswer = (choiceIdx: number) => {
    const qId = placementIds[currentIndex];
    if (!qId) return;
    setAnswers((prev) => ({ ...prev, [qId]: choiceIdx }));
  };

  const handleFinishPlacement = async () => {
    if (submitting) return;
    setSubmitting(true);
    const now = Date.now();

    for (const qId of placementIds) {
      const selected = answers[qId];
      const question = pack.questionsById[qId];
      if (selected === undefined || !question) continue;
      await recordQuestionAttempt({
        packId: pack.manifest.id,
        questionId: question.id,
        subjectId: question.subject,
        topicId: question.topic,
        selectedAnswer: selected,
        isCorrect: selected === question.answer,
        timeSpentMs: Math.round((now - startedAt) / Math.max(1, placementIds.length)),
        mode: 'placement',
      });
    }

    completeOnboarding({ targetExamDate: targetDate || null, dailyGoalItems: dailyGoal });
    setSubmitting(false);
    setStep('summary');
  };

  if (step === 'placement' && placementSpec) {
    const currentQId = placementIds[currentIndex];
    const currentQuestion = currentQId ? pack.questionsById[currentQId] : undefined;
    if (!currentQuestion) {
      return <ErrorState message="ไม่พบข้อสอบวัดระดับ" />;
    }
    const passageGroup = currentQuestion.passageGroupId
      ? pack.passagesById[currentQuestion.passageGroupId]
      : undefined;
    const topicName = pack.manifest.subjects
      .flatMap((s) => s.topics)
      .find((t) => t.id === currentQuestion.topic)?.name;
    const answeredCount = Object.keys(answers).length;

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <Badge variant="secondary">{placementSpec.shortName}</Badge>
            <h1 className="text-lg font-bold text-foreground">แบบทดสอบวัดระดับพื้นฐาน</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              ตอบแล้ว {answeredCount}/{placementIds.length} ข้อ
            </span>
            <Button type="button" variant="ghost" size="sm" onClick={handleSkipToDashboard}>
              ข้ามไปหน้าหลัก
            </Button>
          </div>
        </div>

        <Progress value={((currentIndex + 1) / placementIds.length) * 100} />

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
              questionNumber={currentIndex + 1}
              totalQuestions={placementIds.length}
              topicName={topicName}
              selectedAnswer={answers[currentQuestion.id]}
              showAnswer={false}
              onSelectAnswer={handleSelectPlacementAnswer}
            />

            <div className="flex items-center justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={currentIndex === 0}
                onClick={() => {
                  setItemStartAt(Date.now());
                  setCurrentIndex((i) => Math.max(0, i - 1));
                }}
              >
                ข้อก่อนหน้า
              </Button>

              {currentIndex < placementIds.length - 1 ? (
                <Button
                  type="button"
                  onClick={() => {
                    void itemStartAt;
                    setItemStartAt(Date.now());
                    setCurrentIndex((i) => Math.min(placementIds.length - 1, i + 1));
                  }}
                >
                  ข้อถัดไป
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="success"
                  disabled={submitting}
                  onClick={() => void handleFinishPlacement()}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{submitting ? 'กำลังวิเคราะห์ผล...' : 'ส่งคำตอบและดูผลวิเคราะห์'}</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'summary' && placementSpec) {
    const elapsedSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const report = scoreMockExam(pack, placementSpec, selectedLevel, placementIds, answers, elapsedSec);
    const weakTopics = report.topicResults.slice(0, 3);

    return (
      <Card className="mx-auto max-w-2xl">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-success/15 text-success">
            <Sparkles className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl">วิเคราะห์พื้นฐานของคุณเรียบร้อยแล้ว</CardTitle>
          <CardDescription>
            ทำถูก {report.correctCount} จาก {report.totalQuestions} ข้อ ({formatPercent(report.overallPercentage)})
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            {report.subjectResults.map((subj) => (
              <div
                key={subj.subjectId}
                className="rounded-xl border border-border bg-secondary/40 p-3.5 text-center"
              >
                <div className="text-xs text-muted-foreground">{subj.shortName}</div>
                <div className="mt-1 text-xl font-bold text-primary">
                  {formatPercent(subj.percentage)}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  ถูก {subj.correctCount}/{subj.totalQuestions} ข้อ
                </div>
              </div>
            ))}
          </div>

          {weakTopics.length > 0 && (
            <div className="space-y-2 rounded-xl border border-border bg-card p-4">
              <div className="text-sm font-semibold text-foreground">
                หัวข้อที่แนะนำให้เริ่มทบทวนก่อน
              </div>
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                {weakTopics.map((t) => (
                  <li key={t.topicId} className="flex items-center justify-between">
                    <span>• {t.topicName}</span>
                    <Badge variant={t.percentage < 60 ? 'destructive' : 'secondary'}>
                      {formatPercent(t.percentage)}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <Button type="button" size="lg" className="w-full" onClick={() => navigate('/dashboard')}>
            <span>เข้าสู่แดชบอร์ดและเริ่มแผนการอ่านวันนี้</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="rounded-2xl border border-primary/15 bg-gradient-to-br from-primary via-primary to-primary/90 p-6 text-primary-foreground shadow-md sm:p-8">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
          <GraduationCap className="h-4 w-4 text-accent" />
          <span>ระบบติวและ Mock Exam สอบ ก.พ. (ภาค ก.)</span>
        </div>
        <h1 className="text-2xl font-bold leading-snug sm:text-3xl">
          เตรียมสอบ ก.พ. อย่างเป็นระบบ ทีละขั้น ไม่ต้องกังวล
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-primary-foreground/85 sm:text-base">
          ฝึกทำโจทย์ครบทั้ง 3 วิชาหลัก เรียนบทเรียนสรุป ท่องแฟลชการ์ดมาตรากฎหมาย และจำลองสอบเสมือนจริงตามเกณฑ์สำนักงาน ก.พ.
          ทำงานแบบออฟไลน์และเก็บข้อมูลไว้ในเครื่องของคุณอย่างปลอดภัย
        </p>
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">ตั้งเป้าหมายการเตรียมสอบของคุณ</CardTitle>
          <CardDescription>
            ข้อมูลนี้ใช้สำหรับนับถอยหลังวันสอบ ประเมินเกณฑ์ผ่าน และจัดรายการงานแนะนำประจำวัน
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">ระดับวุฒิการศึกษาที่จะสมัครสอบ</label>
            <div className="flex flex-wrap gap-2">
              {pack.blueprint.levels.map((lvl) => (
                <Button
                  key={lvl.id}
                  type="button"
                  size="sm"
                  disabled={!lvl.available}
                  variant={lvl.id === selectedLevel.id ? 'default' : 'outline'}
                  onClick={() => setSelectedLevel(pack.manifest.id, lvl.id)}
                >
                  {lvl.name}
                  {!lvl.available && ' (เร็ว ๆ นี้)'}
                </Button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">{selectedLevel.description}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label
                htmlFor="target-exam-date"
                className="flex items-center gap-1.5 text-sm font-semibold text-foreground"
              >
                <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>วันสอบเป้าหมาย (ปรับเปลี่ยนได้ภายหลัง)</span>
              </label>
              <input
                id="target-exam-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>

            <div className="space-y-2">
              <div className="text-sm font-semibold text-foreground">เป้าหมายฝึกทำโจทย์ต่อวัน</div>
              <div className="flex flex-wrap gap-2">
                {[10, 15, 25, 40].map((num) => (
                  <Button
                    key={num}
                    type="button"
                    size="sm"
                    variant={dailyGoal === num ? 'default' : 'outline'}
                    onClick={() => setDailyGoal(num)}
                  >
                    {num} ข้อ/วัน
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row">
            <Button type="button" size="lg" className="flex-1" onClick={handleStartPlacement}>
              <ClipboardList className="h-5 w-5" aria-hidden="true" />
              <span>เริ่มสอบวัดระดับ {placementSpec?.subjects.reduce((s, x) => s + x.totalItems, 0) ?? 18} ข้อ</span>
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={handleSkipToDashboard}
            >
              <span>ข้ามไปหน้าแดชบอร์ดก่อน</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
