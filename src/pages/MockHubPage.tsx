import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Hash,
  Layers,
  Play,
  ShieldAlert,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useActiveExamPack } from '@/hooks/useExamPack';
import {
  deleteMockExam,
  getInProgressMockExam,
  listCompletedMockExams,
  saveMockExamSession,
} from '@/db/repository';
import { sampleExamByBlueprint } from '@/engine/blueprintSampler';
import { sampleCombinedExam, sampleExamByProfile } from '@/engine/profileSampler';
import { getProfileMetrics, scaleProfileForMiniMock } from '@/packs/profileMetrics';
import { loadExamPack } from '@/packs/registry';
import type { AgencyProfile, BlueprintExamSpec } from '@/packs/schema';
import { useAppStore } from '@/store/useAppStore';
import { formatPercent, formatThaiDate, generateId } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/ui/states';

export function MockHubPage() {
  const navigate = useNavigate();
  const { pack, selectedLevel, activeProfile, allProfiles, isLoading, error } = useActiveExamPack();
  const setSelectedLevel = useAppStore((s) => s.setSelectedLevel);
  const setActiveProfile = useAppStore((s) => s.setActiveProfile);
  const [timerMode, setTimerMode] = useState<'strict' | 'pauseable'>('pauseable');
  const [customSeedInput, setCustomSeedInput] = useState<string>('');
  const [startingCombined, setStartingCombined] = useState(false);

  const packId = pack?.manifest.id ?? 'pak-kor';
  const inProgress = useLiveQuery(() => getInProgressMockExam(packId), [packId]);
  const history = useLiveQuery(() => listCompletedMockExams(packId), [packId], []);

  if (isLoading) return <LoadingState message="กำลังโหลดระบบจำลองสอบ..." />;
  if (error || !pack || !selectedLevel) {
    return <ErrorState message={error ?? 'ไม่พบข้อมูลจำลองสอบ'} />;
  }

  const resolveSeed = () => {
    const parsedSeed = Number(customSeedInput.trim());
    return Number.isFinite(parsedSeed) && parsedSeed > 0
      ? Math.floor(parsedSeed)
      : Math.floor(Math.random() * 900000) + 100000;
  };

  const startExam = async (exam: BlueprintExamSpec) => {
    const seed = resolveSeed();
    const questionIds = sampleExamByBlueprint(pack, exam, seed);
    const now = Date.now();
    const id = generateId();
    const durationSeconds = exam.timeLimitMinutes * 60;

    await saveMockExamSession({
      id,
      packId: pack.manifest.id,
      examId: exam.id,
      levelId: selectedLevel.id,
      seed,
      status: 'in-progress',
      timerMode,
      questionIds,
      answers: {},
      itemTimeSpentMs: {},
      flaggedIds: [],
      currentIndex: 0,
      durationSeconds,
      remainingSeconds: durationSeconds,
      startedAt: now,
      updatedAt: now,
    });

    navigate(`/mock/run/${id}`);
  };

  const startProfileExam = async (profileToRun: AgencyProfile, isMini = false) => {
    const seed = resolveSeed();
    const targetProfile = isMini ? scaleProfileForMiniMock(profileToRun, 20) : profileToRun;
    const sampled = sampleExamByProfile(pack, targetProfile, seed);
    const now = Date.now();
    const id = generateId();
    const durationSeconds = targetProfile.timeLimitMin * 60;

    await saveMockExamSession({
      id,
      packId: pack.manifest.id,
      examId: isMini ? `profile-mini:${profileToRun.id}` : `profile:${profileToRun.id}`,
      profileId: profileToRun.id,
      profileSnapshot: targetProfile,
      sectionAssignments: sampled.sectionAssignments,
      levelId: selectedLevel.id,
      seed,
      status: 'in-progress',
      timerMode,
      questionIds: sampled.questionIds,
      answers: {},
      itemTimeSpentMs: {},
      flaggedIds: [],
      currentIndex: 0,
      durationSeconds,
      remainingSeconds: durationSeconds,
      startedAt: now,
      updatedAt: now,
    });

    navigate(`/mock/run/${id}`);
  };

  const startCombinedExam = async (profileToRun: AgencyProfile, quickMini = false) => {
    setStartingCombined(true);
    try {
      const seed = resolveSeed();
      const phaseAPack = await loadExamPack(profileToRun.phaseAPackId || 'pak-kor');
      const phaseAExam =
        phaseAPack.blueprint.exams.find((e) =>
          quickMini ? e.category === 'mini' : e.category === 'official',
        ) ?? phaseAPack.blueprint.exams[0]!;
      const targetProfile = quickMini ? scaleProfileForMiniMock(profileToRun, 20) : profileToRun;

      const combined = sampleCombinedExam({
        phaseAPack,
        phaseAExam,
        phaseBPack: pack,
        profile: targetProfile,
        seed,
      });

      const firstSegment = combined.phaseSegments[0]!;
      const now = Date.now();
      const id = generateId();

      await saveMockExamSession({
        id,
        packId: pack.manifest.id,
        examId: quickMini ? `combined-mini:${profileToRun.id}` : `combined:${profileToRun.id}`,
        profileId: profileToRun.id,
        profileSnapshot: targetProfile,
        isCombined: true,
        phaseSegments: combined.phaseSegments,
        activePhaseIndex: 0,
        sectionAssignments: combined.sectionAssignments,
        levelId: phaseAPack.blueprint.defaultLevelId,
        seed,
        status: 'in-progress',
        timerMode,
        questionIds: combined.questionIds,
        answers: {},
        itemTimeSpentMs: {},
        flaggedIds: [],
        currentIndex: 0,
        durationSeconds: firstSegment.durationSeconds,
        remainingSeconds: firstSegment.remainingSeconds,
        startedAt: now,
        updatedAt: now,
      });

      navigate(`/mock/run/${id}`);
    } finally {
      setStartingCombined(false);
    }
  };

  const examSpecs = pack.blueprint.exams.filter((e) => e.category !== 'placement');
  const profileMetrics = activeProfile ? getProfileMetrics(activeProfile) : null;
  const miniProfilePreview = activeProfile ? scaleProfileForMiniMock(activeProfile, 20) : null;
  const miniMetrics = miniProfilePreview ? getProfileMetrics(miniProfilePreview) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            จำลองสอบเสมือนจริง ({pack.manifest.shortName})
          </h1>
          <p className="text-sm text-muted-foreground">
            {activeProfile
              ? `สุ่มข้อสอบตามโครงสร้างโปรไฟล์ "${activeProfile.shortNameTh}" จับเวลาในโหมดโฟกัส รองรับคีย์ลัด 1–4, F, ←/→ และแชร์ชุดสอบด้วยรหัส Seed`
              : 'สุ่มข้อสอบตามโครงสร้าง blueprint.json จับเวลาในโหมดโฟกัส รองรับคีย์ลัด 1–4, F, ←/→ และแชร์ชุดสอบด้วยรหัส Seed ได้'}
          </p>
        </div>

        <Button asChild variant="outline" size="sm">
          <Link to="/profiles">
            <Building2 className="h-4 w-4" aria-hidden="true" />
            <span>เปลี่ยนภาคสอบ / โปรไฟล์หน่วยงาน</span>
          </Link>
        </Button>
      </div>

      {/* Level / Profile, Timer & Optional Seed */}
      <Card>
        <CardContent className="grid gap-5 p-5 lg:grid-cols-3">
          {activeProfile ? (
            <div className="space-y-2">
              <div className="text-sm font-semibold text-foreground">โปรไฟล์หน่วยงาน (ภาค ข.)</div>
              <select
                aria-label="เลือกโปรไฟล์หน่วยงานสำหรับจำลองสอบ"
                value={activeProfile.id}
                onChange={(e) => setActiveProfile(pack.manifest.id, e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
              >
                {allProfiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.shortNameTh} — {p.nameTh}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground">
                {activeProfile.passCriteria.descriptionTh}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-sm font-semibold text-foreground">ระดับวุฒิการศึกษา (เกณฑ์ผ่าน)</div>
              <div className="flex flex-wrap gap-2">
                {pack.blueprint.levels
                  .filter((l) => l.available)
                  .map((lvl) => (
                    <Button
                      key={lvl.id}
                      type="button"
                      size="sm"
                      variant={lvl.id === selectedLevel.id ? 'default' : 'outline'}
                      onClick={() => setSelectedLevel(pack.manifest.id, lvl.id)}
                    >
                      {lvl.name}
                    </Button>
                  ))}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-xs text-muted-foreground">
                {pack.manifest.subjects.map((s) => (
                  <span key={s.id}>
                    {s.shortName}:{' '}
                    <strong className="text-foreground">
                      ≥ {selectedLevel.subjectPassThresholds[s.id]}%
                    </strong>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="text-sm font-semibold text-foreground">รูปแบบการจับเวลา</div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant={timerMode === 'pauseable' ? 'default' : 'outline'}
                onClick={() => setTimerMode('pauseable')}
              >
                ยืดหยุ่น (พักเวลาได้)
              </Button>
              <Button
                type="button"
                size="sm"
                variant={timerMode === 'strict' ? 'default' : 'outline'}
                onClick={() => setTimerMode('strict')}
              >
                เหมือนห้องสอบจริง (ห้ามพัก)
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              บันทึกสถานะลง IndexedDB อัตโนมัติ รีเฟรชหน้าเว็บได้โดยไม่เสียคำตอบ
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="mock-seed-input"
              className="flex items-center gap-1.5 text-sm font-semibold text-foreground"
            >
              <Hash className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>รหัสชุดสอบ Seed (ไม่บังคับ)</span>
            </label>
            <input
              id="mock-seed-input"
              type="number"
              min={1}
              placeholder="เว้นว่างเพื่อสุ่มอัตโนมัติ เช่น 48291"
              value={customSeedInput}
              onChange={(e) => setCustomSeedInput(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
            />
            <p className="text-xs text-muted-foreground">
              ใส่รหัส Seed เดียวกันกับเพื่อนเพื่อทำชุดข้อสอบลำดับเดียวกันเป๊ะ
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Resume in-progress */}
      {inProgress && (
        <Card className="border-warning/50 bg-warning/10">
          <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
              <div>
                <div className="font-semibold text-foreground">
                  มีชุดข้อสอบที่กำลังทำค้างไว้:{' '}
                  {inProgress.profileSnapshot?.nameTh ??
                    pack.blueprint.exams.find((e) => e.id === inProgress.examId)?.name ??
                    inProgress.examId}
                </div>
                <div className="text-xs text-muted-foreground">
                  ตอบแล้ว {Object.keys(inProgress.answers).length} / {inProgress.questionIds.length}{' '}
                  ข้อ • Seed: {inProgress.seed} • อัปเดตล่าสุด {formatThaiDate(inProgress.updatedAt)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button asChild size="sm">
                <Link to={`/mock/run/${inProgress.id}`}>
                  <span>ทำข้อสอบต่อ</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => void deleteMockExam(inProgress.id)}
                aria-label="ยกเลิกชุดข้อสอบที่ค้างไว้"
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Law verification notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-warning/35 bg-warning/10 p-3.5 text-xs text-foreground">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
        <p>
          <strong>หมายเหตุสำหรับข้อสอบกฎหมาย:</strong> ข้อสอบกฎหมายดิจิทัลและกฎหมายราชการจะมีป้ายระบุสถานะ
          &ldquo;รอตรวจสอบความถูกต้องทางกฎหมาย&rdquo; พร้อมแหล่งอ้างอิงมาตราอย่างชัดเจน จนกว่าจะผ่านการตรวจทานโดยผู้เชี่ยวชาญ
        </p>
      </div>

      {/* Phase B Agency Profile Exam Cards */}
      {activeProfile && profileMetrics && miniMetrics ? (
        <section className="grid gap-4 md:grid-cols-2">
          {/* Combined Mode Card (when includesPhaseA === true) */}
          {activeProfile.includesPhaseA && (
            <Card className="border-2 border-primary/50 bg-primary/5 shadow-md md:col-span-2">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="default">
                    <Layers className="mr-1 h-3 w-3" /> โหมดสอบรวม 2 ภาค (ภาค ก. + ภาค ข.)
                  </Badge>
                  <Badge variant="warning">เหมือนวันสอบจริง กสถ. / ท้องถิ่น</Badge>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    ภาค ก. {activeProfile.phaseATimeLimitMin ?? 120} นาที + ภาค ข.{' '}
                    {activeProfile.timeLimitMin} นาที
                  </span>
                </div>
                <CardTitle className="text-lg">
                  จำลองสอบรวม ภาค ก. + ภาค ข. — {activeProfile.shortNameTh}
                </CardTitle>
                <CardDescription>
                  แบ่งสอบเป็น 2 ช่วงต่อเนื่อง (ช่วงเช้า ภาค ก. → พักระหว่างภาค → ช่วงบ่าย ภาค ข.)
                  แยกจับเวลาและประเมินเกณฑ์ผ่านร้อยละ 60 อิสระทั้งสองภาคตามประกาศจริง
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2 text-xs">
                  <Badge variant="outline">ช่วงที่ 1: ภาค ก. (100 ข้อ / 200 คะแนน)</Badge>
                  <Badge variant="outline">
                    ช่วงที่ 2: ภาค ข. ({profileMetrics.totalItems} ข้อ / {profileMetrics.totalScore}{' '}
                    คะแนน)
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={startingCombined}
                    onClick={() => void startCombinedExam(activeProfile, true)}
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>ชุดรวมแบบย่อ (20 + 20 ข้อ)</span>
                  </Button>
                  <Button
                    type="button"
                    disabled={startingCombined}
                    onClick={() => void startCombinedExam(activeProfile, false)}
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>{startingCombined ? 'กำลังจัดชุดสอบ...' : 'เริ่มสอบรวมชุดเต็ม'}</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Profile Full Mock */}
          <Card className="border-primary/40 shadow-sm md:col-span-2">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default">ชุดเต็มตามโปรไฟล์หน่วยงาน</Badge>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  {activeProfile.timeLimitMin} นาที
                </span>
                <span className="text-xs text-muted-foreground">
                  {profileMetrics.totalItems} ข้อ • {profileMetrics.totalScore} คะแนน • เกณฑ์ผ่าน ≥{' '}
                  {activeProfile.passCriteria.overallPercent}%
                </span>
              </div>
              <CardTitle className="text-lg">จำลองสอบ ภาค ข. — {activeProfile.nameTh}</CardTitle>
              <CardDescription>{activeProfile.notes}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-1.5 text-xs">
                {activeProfile.sections.map((sec, idx) => (
                  <Badge key={sec.id ?? idx} variant="outline">
                    {sec.labelTh.length > 28 ? `${sec.labelTh.slice(0, 28)}…` : sec.labelTh}:{' '}
                    {sec.items} ข้อ
                  </Badge>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button type="button" onClick={() => void startProfileExam(activeProfile, false)}>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>เริ่มทำข้อสอบชุดเต็ม ({profileMetrics.totalItems} ข้อ)</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Profile Mini Mock */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">มินิเทสต์ตามน้ำหนักโปรไฟล์</Badge>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  {miniProfilePreview?.timeLimitMin ?? 45} นาที
                </span>
                <span className="text-xs text-muted-foreground">
                  {miniMetrics.totalItems} ข้อ • {miniMetrics.totalScore} คะแนน
                </span>
              </div>
              <CardTitle className="text-base">
                มินิเทสต์ ภาค ข. — {activeProfile.shortNameTh}
              </CardTitle>
              <CardDescription className="text-xs">
                ย่อสัดส่วนจากโปรไฟล์หน่วยงานเหลือ {miniMetrics.totalItems} ข้อ เพื่อฝึกจับเวลาสั้นและเช็กความพร้อมอย่างรวดเร็ว
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-end">
              <Button
                type="button"
                variant="secondary"
                onClick={() => void startProfileExam(activeProfile, true)}
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>เริ่มมินิเทสต์ ({miniMetrics.totalItems} ข้อ)</span>
              </Button>
            </CardContent>
          </Card>

          {/* Written / Practical Link Card */}
          {pack.writtenQuestions.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">อัตนัย & ปฏิบัติการ (ประเมินตนเอง)</Badge>
                  <span className="text-xs text-muted-foreground">
                    {pack.writtenQuestions.length} โจทย์พร้อมเกณฑ์ Rubric
                  </span>
                </div>
                <CardTitle className="text-base">ฝึกเขียนตอบอัตนัย / ปฏิบัติการ</CardTitle>
                <CardDescription className="text-xs">
                  {activeProfile.writtenComponentNoteTh ??
                    'ฝึกเขียนตอบโจทย์ Subnetting VLSM, SQL, ออกแบบระบบ, Ransomware IR และ PDPA พร้อมแนวคำตอบมาตรฐานและเช็กลิสต์ Rubric'}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex justify-end">
                <Button asChild variant="outline">
                  <Link to="/practice/run?mode=written">
                    <span>เปิดโหมดฝึกอัตนัย/ปฏิบัติการ</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </section>
      ) : (
        /* Standard Phase A Blueprint Exam Mode Cards */
        <section className="grid gap-4 md:grid-cols-2">
          {examSpecs.map((exam) => {
            const totalQ = exam.subjects.reduce((sum, s) => sum + s.totalItems, 0);
            const totalPts = exam.subjects.reduce(
              (sum, s) => sum + s.totalItems * s.pointsPerItem,
              0,
            );
            const isOfficial = exam.category === 'official';

            return (
              <Card
                key={exam.id}
                className={isOfficial ? 'border-primary/40 shadow-md md:col-span-2' : ''}
              >
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={isOfficial ? 'default' : 'secondary'}>{exam.shortName}</Badge>
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" />
                      {exam.timeLimitMinutes} นาที
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {totalQ} ข้อ • {totalPts} คะแนน
                    </span>
                  </div>
                  <CardTitle className="text-lg">{exam.name}</CardTitle>
                  <CardDescription>{exam.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap gap-2 text-xs">
                    {exam.subjects.map((q) => {
                      const subj = pack.manifest.subjects.find((s) => s.id === q.subjectId);
                      return (
                        <Badge key={q.subjectId} variant="outline">
                          {subj?.shortName}: {q.totalItems} ข้อ
                        </Badge>
                      );
                    })}
                  </div>
                  <Button type="button" onClick={() => void startExam(exam)}>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>เริ่มทำข้อสอบ</span>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </section>
      )}

      {/* History */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-foreground">ประวัติผลการจำลองสอบ</h2>
        {history.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              ยังไม่มีประวัติการจำลองสอบ เริ่มจากมินิเทสต์หรือชุดเต็มได้เลย
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3">
            {history.map((item) => {
              const report = item.result;
              return (
                <Card key={item.id}>
                  <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-foreground">
                          {report?.examName ?? item.examId}
                        </span>
                        {report && (
                          <Badge variant={report.passed ? 'success' : 'destructive'}>
                            {report.passed ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" /> ผ่านเกณฑ์
                              </>
                            ) : (
                              <>
                                <XCircle className="h-3 w-3" /> ไม่ผ่านเกณฑ์
                              </>
                            )}
                          </Badge>
                        )}
                        <Badge variant="outline">Seed: {item.seed}</Badge>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatThaiDate(item.completedAt ?? item.updatedAt)}
                        {report &&
                          ` • คะแนนรวม ${report.totalScore}/${report.maxScore} (${formatPercent(report.overallPercentage)}) • เฉลี่ย ${report.averageTimePerItemSeconds} วินาที/ข้อ`}
                      </div>
                    </div>
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/mock/result/${item.id}`}>
                        <span>ดูผลและเฉลย</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
