import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Hash,
  Play,
  ShieldAlert,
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
import type { BlueprintExamSpec } from '@/packs/schema';
import { useAppStore } from '@/store/useAppStore';
import { formatPercent, formatThaiDate, generateId } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/ui/states';

export function MockHubPage() {
  const navigate = useNavigate();
  const { pack, selectedLevel, isLoading, error } = useActiveExamPack();
  const setSelectedLevel = useAppStore((s) => s.setSelectedLevel);
  const [timerMode, setTimerMode] = useState<'strict' | 'pauseable'>('pauseable');
  const [customSeedInput, setCustomSeedInput] = useState<string>('');

  const packId = pack?.manifest.id ?? 'pak-kor';
  const inProgress = useLiveQuery(() => getInProgressMockExam(packId), [packId]);
  const history = useLiveQuery(() => listCompletedMockExams(packId), [packId], []);

  if (isLoading) return <LoadingState message="กำลังโหลดระบบจำลองสอบ..." />;
  if (error || !pack || !selectedLevel) {
    return <ErrorState message={error ?? 'ไม่พบข้อมูลจำลองสอบ'} />;
  }

  const startExam = async (exam: BlueprintExamSpec) => {
    const parsedSeed = Number(customSeedInput.trim());
    const seed =
      Number.isFinite(parsedSeed) && parsedSeed > 0
        ? Math.floor(parsedSeed)
        : Math.floor(Math.random() * 900000) + 100000;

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

  const examSpecs = pack.blueprint.exams.filter((e) => e.category !== 'placement');

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          จำลองสอบเสมือนจริง ({pack.manifest.shortName})
        </h1>
        <p className="text-sm text-muted-foreground">
          สุ่มข้อสอบตามโครงสร้าง blueprint.json จับเวลาในโหมดโฟกัส รองรับคีย์ลัด 1–4, F, ←/→ และแชร์ชุดสอบด้วยรหัส Seed ได้
        </p>
      </div>

      {/* Level, Timer & Optional Seed */}
      <Card>
        <CardContent className="grid gap-5 p-5 lg:grid-cols-3">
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
                  {pack.blueprint.exams.find((e) => e.id === inProgress.examId)?.name ??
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
          <strong>หมายเหตุสำหรับข้อสอบกฎหมาย:</strong> ข้อสอบในวิชาความรู้และลักษณะการเป็นข้าราชการที่ดีจะมีป้ายระบุสถานะ
          &ldquo;รอตรวจสอบความถูกต้องทางกฎหมาย&rdquo; พร้อมแหล่งอ้างอิงมาตราอย่างชัดเจน จนกว่าจะผ่านการตรวจทานโดยผู้เชี่ยวชาญ
        </p>
      </div>

      {/* Exam Mode Cards */}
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

      {/* History */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-foreground">ประวัติผลการจำลองสอบ</h2>
        {history.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              ยังไม่มีประวัติการจำลองสอบ เริ่มจากมินิเทสต์ 20 ข้อหรือชุดเต็มรูปแบบ 100 ข้อได้เลย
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
