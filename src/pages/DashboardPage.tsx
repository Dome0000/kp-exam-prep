import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Layers,
  ListChecks,
  PenTool,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useActiveExamPack } from '@/hooks/useExamPack';
import {
  getActiveMistakes,
  getDueSrsCards,
  getInProgressMockExam,
  getPackLessonProgress,
  getPackTagStats,
  getPackTopicStats,
  getStudyStreak,
  listCompletedMockExams,
} from '@/db/repository';
import { buildTodayTasks } from '@/engine/studyPlan';
import { computeProfileTopicCoverage } from '@/engine/topicCoverage';
import { TopicCoveragePanel } from '@/components/content/TopicCoveragePanel';
import { useAppStore } from '@/store/useAppStore';
import { formatPercent } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { ErrorState, LoadingState } from '@/components/ui/states';

function getDaysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
}

export function DashboardPage() {
  const { pack, allPacks, selectedLevel, activeProfile, allProfiles, isLoading, error } =
    useActiveExamPack();
  const setActivePackId = useAppStore((s) => s.setActivePackId);
  const setActiveProfile = useAppStore((s) => s.setActiveProfile);
  const setSelectedLevel = useAppStore((s) => s.setSelectedLevel);
  const targetExamDate = useAppStore((s) => s.targetExamDate);
  const dailyGoalItems = useAppStore((s) => s.dailyGoalItems);

  const packId = pack?.manifest.id ?? 'pak-kor';

  const lessonProgress = useLiveQuery(() => getPackLessonProgress(packId), [packId], []);
  const activeMistakes = useLiveQuery(() => getActiveMistakes(packId), [packId], []);
  const dueSrs = useLiveQuery(() => getDueSrsCards(packId), [packId], []);
  const topicStats = useLiveQuery(() => getPackTopicStats(packId), [packId], []);
  const tagStats = useLiveQuery(() => getPackTagStats(packId), [packId], []);
  const completedMocks = useLiveQuery(() => listCompletedMockExams(packId), [packId], []);
  const inProgressMock = useLiveQuery(() => getInProgressMockExam(packId), [packId]);
  const streak = useLiveQuery(() => getStudyStreak(), [], {
    currentStreak: 0,
    totalStudyDays: 0,
    studiedToday: false,
    todayQuestionsAnswered: 0,
  });

  if (isLoading) return <LoadingState message="กำลังโหลดแดชบอร์ดเตรียมสอบ..." />;
  if (error || !pack || !selectedLevel) {
    return <ErrorState message={error ?? 'ไม่พบข้อมูลชุดข้อสอบ'} />;
  }

  const completedLessonIds = new Set(
    lessonProgress.filter((l) => l.completed).map((l) => l.lessonId),
  );
  const lessonPct =
    pack.lessons.length > 0 ? (completedLessonIds.size / pack.lessons.length) * 100 : 0;

  const daysUntilExam = getDaysUntil(targetExamDate);

  const topicLookup = new Map<string, { name: string; subjectId: string; subjectShort: string }>();
  for (const subject of pack.manifest.subjects) {
    for (const topic of subject.topics) {
      topicLookup.set(topic.id, {
        name: topic.name,
        subjectId: subject.id,
        subjectShort: subject.shortName,
      });
    }
  }

  // Top 3 weak topics
  const topWeakTopics = [...topicStats]
    .filter((t) => t.attempts >= 1)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 3);

  const todayTasks = buildTodayTasks({
    pack,
    dueSrsCount: dueSrs.length,
    activeMistakeCount: activeMistakes.length,
    topicStats,
    todayQuestionsAnswered: streak.todayQuestionsAnswered,
    dailyGoalItems,
    completedLessonIds,
  });

  const latestMock = completedMocks[0];
  const profileCoverage = activeProfile
    ? computeProfileTopicCoverage(activeProfile, pack.questions, tagStats)
    : null;

  return (
    <div className="space-y-6">
      {/* Hero + Exam Countdown */}
      <section className="rounded-2xl border border-primary/15 bg-gradient-to-br from-primary via-primary to-primary/90 p-6 text-primary-foreground shadow-md">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-accent text-accent-foreground">{pack.manifest.shortName}</Badge>
              <Badge className="bg-white/15 text-primary-foreground">
                {selectedLevel.name}
              </Badge>
              <Badge className="bg-white/15 text-primary-foreground">
                {pack.questions.length} ข้อ • {pack.lessons.length} บทเรียน • {pack.flashcards.length} แฟลชการ์ด
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{pack.manifest.name}</h1>
            <p className="max-w-2xl text-sm text-primary-foreground/85">{pack.manifest.description}</p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-center backdrop-blur">
              <div className="flex items-center justify-center gap-1.5 text-xs text-primary-foreground/80">
                <CalendarClock className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>นับถอยหลังวันสอบ</span>
              </div>
              {daysUntilExam !== null ? (
                <div className="mt-0.5 text-2xl font-bold text-accent">
                  {daysUntilExam > 0
                    ? `อีก ${daysUntilExam} วัน`
                    : daysUntilExam === 0
                      ? 'วันนี้วันสอบ!'
                      : 'เลยวันสอบแล้ว'}
                </div>
              ) : (
                <Link
                  to="/settings"
                  className="mt-1 inline-block text-xs font-semibold text-accent underline"
                >
                  ตั้งวันสอบเป้าหมาย →
                </Link>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                asChild
                size="lg"
                className="bg-accent text-accent-foreground hover:bg-accent/90"
              >
                <Link to="/mock">
                  <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
                  <span>เริ่มจำลองสอบ</span>
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/30 bg-white/10 text-primary-foreground hover:bg-white/20 hover:text-primary-foreground"
              >
                <Link to="/practice">
                  <PenTool className="h-5 w-5" aria-hidden="true" />
                  <span>ฝึกทำโจทย์</span>
                </Link>
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-white/15 pt-4 text-xs">
          {allPacks.length > 1 && (
            <label className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>ชุดข้อสอบ:</span>
              <select
                value={pack.manifest.id}
                onChange={(e) => setActivePackId(e.target.value)}
                className="rounded-md border border-white/25 bg-primary/80 px-2.5 py-1 text-xs text-primary-foreground"
              >
                {allPacks.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.shortName} — {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          {activeProfile && allProfiles.length > 0 && (
            <label className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>โปรไฟล์หน่วยงาน:</span>
              <select
                value={activeProfile.id}
                onChange={(e) => setActiveProfile(pack.manifest.id, e.target.value)}
                className="rounded-md border border-white/25 bg-primary/80 px-2.5 py-1 text-xs text-primary-foreground"
              >
                {allProfiles.map((prof) => (
                  <option key={prof.id} value={prof.id}>
                    {prof.shortNameTh}
                    {prof.isCustom ? ' (สร้างเอง)' : ''}
                  </option>
                ))}
              </select>
            </label>
          )}

          <Link
            to="/profiles"
            className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 text-primary-foreground hover:bg-white/20"
          >
            <Building2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            <span>จัดการโปรไฟล์หน่วยงาน</span>
          </Link>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-primary-foreground/80">ระดับการสอบ:</span>
            {pack.blueprint.levels.map((lvl) => (
              <button
                key={lvl.id}
                type="button"
                disabled={!lvl.available}
                onClick={() => setSelectedLevel(pack.manifest.id, lvl.id)}
                className={
                  lvl.id === selectedLevel.id
                    ? 'rounded-md bg-accent px-2.5 py-1 font-semibold text-accent-foreground'
                    : lvl.available
                      ? 'rounded-md bg-white/10 px-2.5 py-1 text-primary-foreground/90 hover:bg-white/20'
                      : 'cursor-not-allowed rounded-md bg-white/5 px-2.5 py-1 text-primary-foreground/45'
                }
              >
                {lvl.shortName}
                {!lvl.available && ' (เร็ว ๆ นี้)'}
              </button>
            ))}
          </div>

          <Link
            to="/onboarding"
            className="ml-auto inline-flex items-center gap-1 text-accent hover:underline"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>ทำแบบทดสอบวัดระดับใหม่</span>
          </Link>
        </div>
      </section>

      {/* Resume in-progress mock banner */}
      {inProgressMock && (
        <Card className="border-warning/50 bg-warning/10">
          <CardContent className="flex flex-col items-start justify-between gap-3 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
              <div>
                <p className="font-semibold text-foreground">คุณมีข้อสอบจำลองที่ทำค้างไว้</p>
                <p className="text-sm text-muted-foreground">
                  ตอบแล้ว {Object.keys(inProgressMock.answers).length} /{' '}
                  {inProgressMock.questionIds.length} ข้อ ระบบบันทึกสถานะให้อัตโนมัติ
                </p>
              </div>
            </div>
            <Button asChild size="sm">
              <Link to={`/mock/run/${inProgressMock.id}`}>
                <span>ทำข้อสอบต่อ</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Key KPI Cards */}
      <section aria-label="สถิติการเตรียมสอบ" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-warning" aria-hidden="true" />
              ความต่อเนื่อง (Streak)
            </CardDescription>
            <CardTitle className="text-2xl">{streak.currentStreak} วันติดกัน</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              วันนี้ทำไปแล้ว {streak.todayQuestionsAnswered}/{dailyGoalItems} ข้อ • สะสม {streak.totalStudyDays} วัน
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <RotateCcw className="h-4 w-4 text-destructive" aria-hidden="true" />
              รอทบทวน (SRS / ข้อผิด)
            </CardDescription>
            <CardTitle className="text-2xl">
              {dueSrs.length} / {activeMistakes.length} ข้อ
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link to="/review">
                <span>ไปหน้าทบทวนและแฟลชการ์ด</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
              ความคืบหน้าบทเรียน
            </CardDescription>
            <CardTitle className="text-2xl">
              {completedLessonIds.size} / {pack.lessons.length} บท
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Progress value={lessonPct} aria-label="ร้อยละบทเรียนที่เรียนจบ" />
            <p className="mt-2 text-xs text-muted-foreground">เรียนจบแล้ว {formatPercent(lessonPct)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <ClipboardCheck className="h-4 w-4 text-success" aria-hidden="true" />
              ผลจำลองสอบล่าสุด
            </CardDescription>
            <CardTitle className="text-2xl">
              {latestMock?.result ? formatPercent(latestMock.result.overallPercentage) : 'ยังไม่เคยสอบ'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {latestMock?.result
                ? `${latestMock.result.passed ? 'ผ่านเกณฑ์ครบทุกวิชา' : 'ยังไม่ผ่านบางวิชา'} • สอบแล้ว ${completedMocks.length} ครั้ง`
                : 'ลองทำมินิเทสต์ 20 ข้อเพื่อประเมินความพร้อม'}
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Weighted Topic Coverage Panel for Active Agency Profile */}
      {activeProfile && profileCoverage && (
        <section aria-label="ความพร้อมรายหัวข้อตามโปรไฟล์หน่วยงาน">
          <TopicCoveragePanel coverage={profileCoverage} profileNameTh={activeProfile.nameTh} />
        </section>
      )}

      {/* Today's Tasks + Top 3 Weak Topics */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
            <ListChecks className="h-5 w-5 text-primary" aria-hidden="true" />
            <span>งานแนะนำวันนี้</span>
          </h2>
          <Card>
            <CardContent className="divide-y divide-border p-4">
              {todayTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-col gap-2 py-3 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2
                      className={
                        task.completed
                          ? 'mt-0.5 h-5 w-5 shrink-0 text-success'
                          : 'mt-0.5 h-5 w-5 shrink-0 text-muted-foreground/45'
                      }
                      aria-hidden="true"
                    />
                    <div>
                      <div className="text-sm font-semibold text-foreground">{task.title}</div>
                      <div className="text-xs text-muted-foreground">{task.subtitle}</div>
                    </div>
                  </div>
                  <Button asChild size="sm" variant={task.priority === 'high' ? 'default' : 'outline'}>
                    <Link to={task.to}>
                      <span>เริ่มทำ</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-3 lg:col-span-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
            <TrendingUp className="h-5 w-5 text-primary" aria-hidden="true" />
            <span>3 หัวข้อที่ควรเร่งปรับปรุง</span>
          </h2>
          <Card>
            <CardContent className="p-5">
              {topWeakTopics.length === 0 ? (
                <div className="space-y-3 text-sm text-muted-foreground">
                  <p>
                    ยังไม่มีข้อมูลจุดอ่อน แนะนำให้ทำแบบทดสอบวัดระดับ 18 ข้อ หรือเริ่มฝึกทำโจทย์เพื่อให้ระบบวิเคราะห์จุดที่ควรพัฒนาให้
                  </p>
                  <Button asChild size="sm" className="w-full">
                    <Link to="/onboarding">ทำแบบทดสอบวัดระดับ 18 ข้อ</Link>
                  </Button>
                </div>
              ) : (
                <ul className="space-y-4">
                  {topWeakTopics.map((stat, idx) => {
                    const info = topicLookup.get(stat.topicId);
                    return (
                      <li key={stat.topicId} className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2 text-sm">
                          <div>
                            <div className="font-semibold text-foreground">
                              {idx + 1}. {info?.name ?? stat.topicId}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {info?.subjectShort} • ทำแล้ว {stat.attempts} ข้อ
                            </div>
                          </div>
                          <Badge variant={stat.accuracy < 60 ? 'destructive' : 'warning'}>
                            {formatPercent(stat.accuracy)}
                          </Badge>
                        </div>
                        <Progress
                          value={stat.accuracy}
                          indicatorClassName={stat.accuracy < 60 ? 'bg-destructive' : 'bg-warning'}
                        />
                        <Link
                          to={`/practice/run?subject=${stat.subjectId}&topic=${stat.topicId}&limit=10`}
                          className="inline-block text-xs font-medium text-primary hover:underline"
                        >
                          ฝึกเจาะหัวข้อนี้ →
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Per-Subject Progress */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-foreground">
            ความก้าวหน้ารายวิชา ({selectedLevel.shortName})
          </h2>
          <Link to="/learn" className="text-sm font-medium text-primary hover:underline">
            ดูบทเรียนทั้งหมด
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {pack.manifest.subjects.map((subject) => {
            const subjQuestions = pack.questions.filter((q) => q.subject === subject.id);
            const subjLessons = pack.lessons.filter((l) => l.subject === subject.id);
            const doneLessons = subjLessons.filter((l) => completedLessonIds.has(l.id)).length;
            const passPct = selectedLevel.subjectPassThresholds[subject.id] ?? 60;
            const subjStats = topicStats.filter((s) => s.subjectId === subject.id);
            const totalAttempts = subjStats.reduce((s, x) => s + x.attempts, 0);
            const totalCorrect = subjStats.reduce((s, x) => s + x.correct, 0);
            const acc = totalAttempts > 0 ? (totalCorrect / totalAttempts) * 100 : null;

            return (
              <Card key={subject.id} className="flex flex-col justify-between">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{subject.name}</CardTitle>
                    <Badge variant="secondary">เกณฑ์ ≥ {passPct}%</Badge>
                  </div>
                  <CardDescription className="text-xs">{subject.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1 text-xs text-muted-foreground">
                    <div className="flex justify-between">
                      <span>ความแม่นยำเฉลี่ย</span>
                      <strong className="text-foreground">
                        {acc !== null ? formatPercent(acc) : 'ยังไม่เคยทำ'}
                      </strong>
                    </div>
                    <Progress value={acc ?? 0} />
                    <div className="flex justify-between pt-1">
                      <span>บทเรียน {doneLessons}/{subjLessons.length} บท</span>
                      <span>คลังโจทย์ {subjQuestions.length} ข้อ</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button asChild size="sm" variant="secondary" className="flex-1">
                      <Link to={`/learn?subject=${subject.id}`}>บทเรียน</Link>
                    </Button>
                    <Button asChild size="sm" variant="outline" className="flex-1">
                      <Link to={`/practice/run?subject=${subject.id}`}>ฝึกโจทย์</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
