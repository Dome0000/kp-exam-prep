import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  PenTool,
  Share2,
  XCircle,
} from 'lucide-react';
import { useActiveExamPack } from '@/hooks/useExamPack';
import { getMockExamById } from '@/db/repository';
import type { MockExamSessionRecord } from '@/db/database';
import { PassageGroupCard } from '@/components/content/PassageGroupCard';
import { QuestionCard } from '@/components/content/QuestionCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn, formatDuration, formatPercent, formatThaiDate } from '@/lib/utils';

export function MockResultPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { pack, isLoading: packLoading, error: packError } = useActiveExamPack();
  const [session, setSession] = useState<MockExamSessionRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong' | 'unanswered' | 'flagged'>(
    'all',
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!sessionId) return;
    getMockExamById(sessionId).then((rec) => {
      setSession(rec ?? null);
      setLoading(false);
    });
  }, [sessionId]);

  if (packLoading || loading) return <LoadingState message="กำลังโหลดรายงานผลสอบ..." />;
  if (packError || !pack || !session || !session.result) {
    return (
      <ErrorState
        title="ไม่พบรายงานผลการสอบ"
        message={packError ?? 'ไม่พบผลการสอบตามรหัสที่ระบุ'}
        action={
          <Button asChild>
            <Link to="/mock">กลับหน้าจำลองสอบ</Link>
          </Button>
        }
      />
    );
  }

  const report = session.result;
  const flaggedSet = new Set(session.flaggedIds);

  const reviewQuestions = session.questionIds
    .map((qId, idx) => ({
      question: pack.questionsById[qId],
      number: idx + 1,
      selected: session.answers[qId],
      flagged: flaggedSet.has(qId),
    }))
    .filter(
      (item): item is NonNullable<typeof item> & { question: NonNullable<typeof item.question> } =>
        Boolean(item.question),
    )
    .filter((item) => {
      if (reviewFilter === 'wrong') {
        return item.selected !== undefined && item.selected !== item.question.answer;
      }
      if (reviewFilter === 'unanswered') return item.selected === undefined;
      if (reviewFilter === 'flagged') return item.flagged;
      return true;
    });

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#/mock/share?pack=${session.packId}&exam=${session.examId}&seed=${session.seed}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link to="/mock">
            <ArrowLeft className="h-4 w-4" />
            <span>กลับหน้าจำลองสอบ</span>
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => void handleCopyShareLink()}>
            <Share2 className="h-3.5 w-3.5" />
            <span>{copied ? 'คัดลอกลิงก์ชุดสอบแล้ว!' : `แชร์ชุดสอบ (Seed: ${session.seed})`}</span>
          </Button>
          <span className="text-xs text-muted-foreground">
            สอบเมื่อ {formatThaiDate(session.completedAt ?? session.updatedAt)}
          </span>
        </div>
      </div>

      {/* Official-Style Pass/Fail Banner */}
      <Card
        className={cn(
          'border-2',
          report.passed
            ? 'border-success/50 bg-success/10'
            : 'border-destructive/40 bg-destructive/5',
        )}
      >
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div
              className={cn(
                'flex h-12 w-12 shrink-0 items-center justify-center rounded-full',
                report.passed
                  ? 'bg-success text-success-foreground'
                  : 'bg-destructive text-destructive-foreground',
              )}
            >
              {report.passed ? (
                <CheckCircle2 className="h-7 w-7" />
              ) : (
                <XCircle className="h-7 w-7" />
              )}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={report.passed ? 'success' : 'destructive'}>
                  {report.passed ? 'ผลการประเมิน: ผ่านเกณฑ์' : 'ผลการประเมิน: ยังไม่ผ่านเกณฑ์'}
                </Badge>
                <Badge variant="outline">{report.levelName}</Badge>
              </div>
              <h1 className="text-xl font-bold text-foreground sm:text-2xl">{report.examName}</h1>
              <p className="text-sm text-muted-foreground">
                {report.requiresAllSubjectsPass
                  ? 'ตามเกณฑ์สำนักงาน ก.พ. ต้องสอบผ่านเกณฑ์ครบทุกวิชาแยกจากกันจึงจะถือว่าสอบผ่าน'
                  : 'สรุปคะแนนรวมและรายหัวข้อ'}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  เวลาที่ใช้ทั้งหมด: <strong className="text-foreground">{formatDuration(report.totalTimeSpentSeconds)}</strong>
                </span>
                <span>
                  เวลาเฉลี่ยต่อข้อ: <strong className="text-foreground">{report.averageTimePerItemSeconds} วินาที</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card px-5 py-3 text-center shadow-sm">
            <div className="text-xs text-muted-foreground">คะแนนรวม</div>
            <div className="text-2xl font-bold text-primary">
              {report.totalScore} / {report.maxScore}
            </div>
            <div className="text-xs font-medium text-muted-foreground">
              ({formatPercent(report.overallPercentage)}) • ถูก {report.correctCount}/
              {report.totalQuestions} ข้อ
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Per-Subject Breakdown */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-foreground">ผลคะแนนแยกตามรายวิชา</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {report.subjectResults.map((subj) => (
            <Card key={subj.subjectId}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">{subj.subjectName}</CardTitle>
                  <Badge variant={subj.passed ? 'success' : 'destructive'}>
                    {subj.passed ? 'ผ่าน' : 'ไม่ผ่าน'}
                  </Badge>
                </div>
                <CardDescription>เกณฑ์ผ่านร้อยละ {subj.passThreshold}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-foreground">
                    {formatPercent(subj.percentage)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {subj.score}/{subj.maxScore} คะแนน ({subj.correctCount}/{subj.totalQuestions} ข้อ)
                  </span>
                </div>
                <Progress
                  value={subj.percentage}
                  indicatorClassName={subj.passed ? 'bg-success' : 'bg-destructive'}
                />
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Per-Topic Breakdown */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-foreground">วิเคราะห์คะแนนรายหัวข้อ</h2>
        <Card>
          <CardContent className="divide-y divide-border p-4">
            {report.topicResults.map((topic) => (
              <div
                key={topic.topicId}
                className="flex flex-col gap-2 py-3 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-foreground">{topic.topicName}</div>
                  <div className="text-xs text-muted-foreground">
                    ถูก {topic.correctCount} จาก {topic.totalQuestions} ข้อ (
                    {formatPercent(topic.percentage)})
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-32">
                    <Progress
                      value={topic.percentage}
                      indicatorClassName={
                        topic.percentage >= 70
                          ? 'bg-success'
                          : topic.percentage >= 50
                            ? 'bg-warning'
                            : 'bg-destructive'
                      }
                    />
                  </div>
                  <Button asChild size="sm" variant="outline">
                    <Link to={`/practice/run?subject=${topic.subjectId}&topic=${topic.topicId}`}>
                      <PenTool className="h-3.5 w-3.5" />
                      <span>ฝึกเพิ่ม</span>
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      {/* Full Answer Review */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
            <ClipboardCheck className="h-5 w-5 text-primary" />
            <span>เฉลยและคำอธิบายอย่างละเอียด</span>
          </h2>

          <Tabs
            value={reviewFilter}
            onValueChange={(v) =>
              setReviewFilter(v as 'all' | 'wrong' | 'unanswered' | 'flagged')
            }
          >
            <TabsList>
              <TabsTrigger value="all">ทั้งหมด ({session.questionIds.length})</TabsTrigger>
              <TabsTrigger value="wrong">
                ตอบผิด (
                {
                  session.questionIds.filter(
                    (id) =>
                      session.answers[id] !== undefined &&
                      session.answers[id] !== pack.questionsById[id]?.answer,
                  ).length
                }
                )
              </TabsTrigger>
              <TabsTrigger value="unanswered">
                ไม่ได้ตอบ (
                {session.questionIds.filter((id) => session.answers[id] === undefined).length})
              </TabsTrigger>
              <TabsTrigger value="flagged">ปักธงไว้ ({session.flaggedIds.length})</TabsTrigger>
            </TabsList>
            <TabsContent value={reviewFilter} className="hidden" />
          </Tabs>
        </div>

        {reviewQuestions.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              ไม่มีข้อสอบในตัวกรองนี้
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-5">
            {reviewQuestions.map(({ question, number, selected }, idx) => {
              const passageGroup = question.passageGroupId
                ? pack.passagesById[question.passageGroupId]
                : undefined;
              const prevGroupId =
                idx > 0 ? reviewQuestions[idx - 1]?.question.passageGroupId : undefined;
              const showGroup = passageGroup && passageGroup.id !== prevGroupId;
              const topicName = pack.manifest.subjects
                .flatMap((s) => s.topics)
                .find((t) => t.id === question.topic)?.name;

              return (
                <div key={question.id} className="space-y-3">
                  {showGroup && <PassageGroupCard group={passageGroup} defaultExpanded={false} />}
                  <QuestionCard
                    question={question}
                    questionNumber={number}
                    totalQuestions={session.questionIds.length}
                    topicName={topicName}
                    selectedAnswer={selected}
                    showAnswer={true}
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
