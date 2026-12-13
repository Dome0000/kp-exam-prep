import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  Filter,
  PenTool,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useActiveExamPack } from '@/hooks/useExamPack';
import { getPackTopicStats } from '@/db/repository';
import { useAppStore } from '@/store/useAppStore';
import { formatPercent } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { Switch } from '@/components/ui/switch';

export function PracticeHubPage() {
  const navigate = useNavigate();
  const { pack, activeProfile, isLoading, error } = useActiveExamPack();
  const verifiedOnly = useAppStore((s) => s.verifiedOnlyPractice);
  const setVerifiedOnly = useAppStore((s) => s.setVerifiedOnlyPractice);
  const packId = pack?.manifest.id ?? 'pak-kor';

  const topicStats = useLiveQuery(() => getPackTopicStats(packId), [packId], []);

  // Multi-facet filter builder state
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [selectedCount, setSelectedCount] = useState<string>('10');

  if (isLoading) return <LoadingState message="กำลังโหลดคลังโจทย์..." />;
  if (error || !pack) return <ErrorState message={error ?? 'ไม่พบคลังข้อสอบ'} />;

  const statByTopic = new Map(topicStats.map((s) => [s.topicId, s]));
  const availableTopics =
    selectedSubject === 'all'
      ? pack.manifest.subjects.flatMap((s) => s.topics)
      : (pack.manifest.subjects.find((s) => s.id === selectedSubject)?.topics ?? []);

  const filteredQuestionsCount = pack.questions.filter((q) => {
    if (selectedSubject !== 'all' && q.subject !== selectedSubject) return false;
    if (selectedTopic !== 'all' && q.topic !== selectedTopic) return false;
    if (selectedDifficulty !== 'all' && q.difficulty !== Number(selectedDifficulty)) return false;
    if (verifiedOnly && q.reviewStatus !== 'verified') return false;
    return true;
  }).length;

  const handleLaunchFiltered = () => {
    const params = new URLSearchParams();
    if (selectedSubject !== 'all') params.set('subject', selectedSubject);
    if (selectedTopic !== 'all') params.set('topic', selectedTopic);
    if (selectedDifficulty !== 'all') params.set('difficulty', selectedDifficulty);
    if (selectedCount !== 'all') params.set('limit', selectedCount);
    navigate(`/practice/run?${params.toString()}`);
  };

  const countMatching = (subjectId?: string, topicId?: string) =>
    pack.questions.filter((q) => {
      if (subjectId && q.subject !== subjectId) return false;
      if (topicId && q.topic !== topicId) return false;
      if (verifiedOnly && q.reviewStatus !== 'verified') return false;
      return true;
    }).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">ฝึกทำโจทย์รายหัวข้อ</h1>
          <p className="text-sm text-muted-foreground">
            กรองโจทย์ตามวิชา หัวข้อ ระดับความยาก และจำนวนข้อ พร้อมเฉลยละเอียดทันทีและคีย์ลัด 1–4, F, ←/→
          </p>
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-card px-4 py-2.5 shadow-sm">
          <ShieldCheck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <div className="text-xs">
            <div className="font-semibold text-foreground">แสดงเฉพาะข้อที่ตรวจสอบแล้ว</div>
            <div className="text-muted-foreground">ซ่อนข้อกฎหมายที่ยังรอตรวจสอบ</div>
          </div>
          <Switch
            checked={verifiedOnly}
            onCheckedChange={setVerifiedOnly}
            aria-label="แสดงเฉพาะข้อสอบที่ตรวจสอบความถูกต้องแล้ว"
          />
        </label>
      </div>

      {/* Custom Filter Builder */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>จัดชุดฝึกทำโจทย์ตามต้องการ</span>
          </CardTitle>
          <CardDescription>เลือกวิชา หัวข้อ ความยาก และจำนวนข้อที่ต้องการฝึกในรอบนี้</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-muted-foreground">วิชา</span>
              <select
                value={selectedSubject}
                onChange={(e) => {
                  setSelectedSubject(e.target.value);
                  setSelectedTopic('all');
                }}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="all">ทุกวิชา</option>
                {pack.manifest.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shortName}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-medium text-muted-foreground">หัวข้อ</span>
              <select
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="all">ทุกหัวข้อ</option>
                {availableTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-medium text-muted-foreground">ระดับความยาก</span>
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="all">ทุกระดับ (1–3)</option>
                <option value="1">ระดับ 1 — พื้นฐาน</option>
                <option value="2">ระดับ 2 — กลาง</option>
                <option value="3">ระดับ 3 — ท้าทาย</option>
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-medium text-muted-foreground">จำนวนข้อ</span>
              <select
                value={selectedCount}
                onChange={(e) => setSelectedCount(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="5">5 ข้อ</option>
                <option value="10">10 ข้อ</option>
                <option value="20">20 ข้อ</option>
                <option value="all">ทั้งหมดที่ตรงเงื่อนไข</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <span className="text-xs text-muted-foreground">
              พบข้อสอบที่ตรงเงื่อนไข <strong className="text-foreground">{filteredQuestionsCount}</strong> ข้อ
            </span>
            <Button
              type="button"
              disabled={filteredQuestionsCount === 0}
              onClick={handleLaunchFiltered}
            >
              <PenTool className="h-4 w-4" aria-hidden="true" />
              <span>เริ่มทำข้อสอบชุดนี้</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Active Agency Profile Notice */}
      {activeProfile && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 text-xs">
          <div className="flex items-center gap-2 text-foreground">
            <Building2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              โปรไฟล์ที่ใช้งานอยู่: <strong>{activeProfile.nameTh}</strong> (คลังข้อสอบรวม{' '}
              {pack.questions.length} ข้อปรนัย + {pack.writtenQuestions.length} ข้ออัตนัย/ปฏิบัติการ)
            </span>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/profiles">เปลี่ยนโปรไฟล์</Link>
          </Button>
        </div>
      )}

      {/* Unlimited Procedural Generator */}
      <Card className="border-accent/50 bg-accent/10">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-5 w-5 text-warning" aria-hidden="true" />
              <span>
                {pack.manifest.type === 'phase-b'
                  ? 'โจทย์สุ่มอัตโนมัติไม่จำกัด (Subnetting, SQL และเลขฐาน/หน่วยข้อมูล)'
                  : 'โจทย์สุ่มอัตโนมัติไม่จำกัด (อนุกรม และ ร้อยละ)'}
              </span>
            </CardTitle>
            <Badge variant="warning">สร้างโจทย์ใหม่ได้ไม่จำกัด + ตรวจคำตอบอัตโนมัติ</Badge>
          </div>
          <CardDescription>
            {pack.manifest.type === 'phase-b'
              ? 'ฝึกคำนวณ Subnetting (CIDR/Network/Broadcast/VLSM), ทำนายผลและเลือกคำสั่ง SQL จากตารางจริง และแปลงเลขฐาน/หน่วยข้อมูลแบบมีรหัส Seed พร้อมเฉลยวิธีคิดทุกข้อ'
              : 'ฝึกสปีดการคิดเลข ก.พ. ด้วยโจทย์สุ่มแบบมีรหัส Seed ตรวจสอบความถูกต้องของคำตอบทุกข้อพร้อมวิธีทำละเอียด'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2.5">
          {pack.manifest.type === 'phase-b' ? (
            <>
              <Button asChild size="sm">
                <Link to="/practice/run?generator=subnetting&count=10">
                  <span>สุ่มโจทย์ Subnetting (10 ข้อ)</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button asChild size="sm" variant="secondary">
                <Link to="/practice/run?generator=sql&count=10">
                  <span>สุ่มโจทย์ภาษา SQL (10 ข้อ)</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button asChild size="sm" variant="secondary">
                <Link to="/practice/run?generator=number-systems&count=10">
                  <span>สุ่มโจทย์เลขฐาน/หน่วยข้อมูล (10 ข้อ)</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link to="/practice/run?generator=cs-mixed&count=15">
                  <span>สุ่มผสมทั้ง 3 หมวด CS (15 ข้อ)</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </>
          ) : (
            <>
              <Button asChild size="sm">
                <Link to="/practice/run?generator=number-series&count=10">
                  <span>สุ่มโจทย์อนุกรม 10 ข้อ</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button asChild size="sm" variant="secondary">
                <Link to="/practice/run?generator=percentage&count=10">
                  <span>สุ่มโจทย์ร้อยละ 10 ข้อ</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link to="/practice/run?generator=mixed&count=15">
                  <span>สุ่มผสม อนุกรม + ร้อยละ (15 ข้อ)</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      {/* Written / Practical Self-Check Rubric Mode */}
      {pack.writtenQuestions.length > 0 && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <ClipboardList className="h-5 w-5 text-primary" aria-hidden="true" />
                <span>ฝึกเขียนตอบอัตนัยและปฏิบัติการ (ประเมินตนเองด้วยเกณฑ์ Rubric)</span>
              </CardTitle>
              <Badge variant="outline">
                {pack.writtenQuestions.length} โจทย์ • ไม่ตรวจอัตโนมัติ (ประเมินตนเอง)
              </Badge>
            </div>
            <CardDescription>
              รองรับสนามสอบที่มีข้อสอบอัตนัยหรือปฏิบัติการ (เช่น กต., กระทรวงพาณิชย์, มหาวิทยาลัย)
              ฝึกเขียนร่างคำตอบแล้วเทียบกับแนวคำตอบมาตรฐานและให้คะแนนตนเองตามเช็กลิสต์ Rubric
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2.5">
            <Button asChild size="sm">
              <Link to="/practice/run?mode=written">
                <span>ฝึกอัตนัย + ปฏิบัติการทั้งหมด ({pack.writtenQuestions.length} ข้อ)</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/practice/run?mode=written&format=essay">
                <span>
                  เฉพาะข้อสอบอัตนัย (
                  {pack.writtenQuestions.filter((w) => w.formatKind === 'essay').length} ข้อ)
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/practice/run?mode=written&format=practical">
                <span>
                  เฉพาะข้อสอบปฏิบัติการ (
                  {pack.writtenQuestions.filter((w) => w.formatKind === 'practical').length} ข้อ)
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Browse by Subject & Topic */}
      <div className="space-y-6">
        {pack.manifest.subjects.map((subject) => {
          const subjectCount = countMatching(subject.id);
          return (
            <section key={subject.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-foreground">{subject.name}</h2>
                  <p className="text-xs text-muted-foreground">{subject.description}</p>
                </div>
                <Button asChild size="sm" variant="secondary" disabled={subjectCount === 0}>
                  {subjectCount > 0 ? (
                    <Link to={`/practice/run?subject=${subject.id}`}>
                      <span>ฝึกทั้งวิชา ({subjectCount} ข้อ)</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <span>ไม่มีข้อสอบตามตัวกรอง</span>
                  )}
                </Button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {subject.topics.map((topic) => {
                  const qCount = countMatching(subject.id, topic.id);
                  const stat = statByTopic.get(topic.id);

                  return (
                    <Card key={topic.id} className="flex flex-col justify-between">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <CardTitle className="text-sm font-semibold">{topic.name}</CardTitle>
                          <Badge variant="outline">{qCount} ข้อ</Badge>
                        </div>
                        <CardDescription className="text-xs">{topic.description}</CardDescription>
                      </CardHeader>
                      <CardContent className="flex items-center justify-between pt-0">
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          {stat && stat.attempts > 0 ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                              แม่นยำ {formatPercent(stat.accuracy)} ({stat.attempts} ครั้ง)
                            </>
                          ) : (
                            'ยังไม่เคยฝึกหัวข้อนี้'
                          )}
                        </span>
                        <Button asChild size="sm" variant="ghost" disabled={qCount === 0}>
                          {qCount > 0 ? (
                            <Link to={`/practice/run?subject=${subject.id}&topic=${topic.id}`}>
                              ฝึกทำ →
                            </Link>
                          ) : (
                            <span>—</span>
                          )}
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
