import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { exportAgencyProfileJson } from '@/db/backup';
import { saveCustomProfile } from '@/db/repository';
import {
  buildSectionsFromParsedLines,
  parseSyllabusText,
  type MatchConfidence,
  type ParsedSyllabusLine,
} from '@/engine/syllabusParser';
import { checkProfileBankFeasibility } from '@/packs/profileMetrics';
import { resolvePackWithProfile } from '@/packs/profileResolver';
import { listAvailableAddons } from '@/packs/registry';
import {
  AgencyProfileSchema,
  type AgencyProfile,
  type LoadedExamPack,
  type ProfileSection,
} from '@/packs/schema';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { cn } from '@/lib/utils';

const SAMPLE_SYLLABUS = `(๑) ความรู้เกี่ยวกับโครงสร้างข้อมูล และการจัดการฐานข้อมูล (SQL / NoSQL)
(๒) ความรู้เกี่ยวกับการวิเคราะห์ ออกแบบ และพัฒนาระบบสารสนเทศ
(๓) ความรู้เกี่ยวกับการเขียนโปรแกรม การพัฒนาเว็บและแอปพลิเคชัน
(๔) ความรู้เกี่ยวกับระบบเครือข่ายคอมพิวเตอร์และการสื่อสารข้อมูล
(๕) ความรู้เกี่ยวกับระบบรักษาความมั่นคงปลอดภัยไซเบอร์และสารสนเทศ
(๖) ความรู้เกี่ยวกับระบบคลาวด์คอมพิวเตอร์และการประยุกต์ใช้ปัญญาประดิษฐ์ (AI)
(๗) พระราชบัญญัติว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์ พ.ศ. ๒๕๕๐ และที่แก้ไขเพิ่มเติม
(๘) พระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. ๒๕๖๒ และพระราชบัญญัติการรักษาความมั่นคงปลอดภัยไซเบอร์ พ.ศ. ๒๕๖๒`;

const CONFIDENCE_META: Record<
  MatchConfidence,
  { label: string; variant: 'success' | 'warning' | 'secondary' | 'destructive' }
> = {
  high: { label: 'จับคู่แม่นยำสูง', variant: 'success' },
  medium: { label: 'จับคู่ปานกลาง', variant: 'warning' },
  low: { label: 'ความมั่นใจต่ำ', variant: 'secondary' },
  unmatched: { label: 'ยังจับคู่ไม่ได้', variant: 'destructive' },
};

function slugifyProfileId(name: string): string {
  const ascii = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const suffix = String(Date.now()).slice(-5);
  return ascii.length >= 3 ? `custom-${ascii.slice(0, 28)}-${suffix}` : `custom-agency-${suffix}`;
}

export function CustomProfileBuilderPage() {
  const navigate = useNavigate();
  const selectPackAndProfile = useAppStore((s) => s.selectPackAndProfile);
  const targetPackId = 'phase-b-computer-core';

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [rawSyllabus, setRawSyllabus] = useState('');
  const [agencyName, setAgencyName] = useState('');
  const [shortName, setShortName] = useState('');
  const [agencyType, setAgencyType] = useState<AgencyProfile['agencyType']>('custom');
  const [announcementUrl, setAnnouncementUrl] = useState('');
  const [timeLimitMin, setTimeLimitMin] = useState(180);
  const [overallPercent, setOverallPercent] = useState(60);
  const [includesPhaseA, setIncludesPhaseA] = useState(false);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);

  const [parsedLines, setParsedLines] = useState<ParsedSyllabusLine[]>([]);
  const [sections, setSections] = useState<ProfileSection[]>([]);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [resolvedPack, setResolvedPack] = useState<LoadedExamPack | null>(null);
  const [loadingPack, setLoadingPack] = useState(true);

  const availableAddons = useMemo(() => listAvailableAddons(targetPackId), []);

  // Resolve core pack + currently selected add-ons for live bank feasibility check
  const addonsKey = selectedAddons.join(',');
  useEffect(() => {
    let cancelled = false;
    setLoadingPack(true);
    const dummyProfile: AgencyProfile = {
      id: 'preview-custom',
      packId: targetPackId,
      nameTh: 'preview',
      shortNameTh: 'preview',
      agencyType: 'custom',
      sourceUrls: [],
      verifiedAt: '2026-12-13',
      sections: [{ labelTh: 'all', tagPattern: '*', items: 1, scorePerItem: 1 }],
      addons: selectedAddons,
      timeLimitMin: 180,
      passCriteria: { overallPercent: 60, descriptionTh: 'preview' },
      includesPhaseA: false,
      phaseAPackId: 'pak-kor',
      hasWrittenOrPracticalComponent: false,
      notes: '',
    };
    resolvePackWithProfile(targetPackId, dummyProfile)
      .then((loaded) => {
        if (!cancelled) {
          setResolvedPack(loaded);
          setLoadingPack(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadingPack(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addonsKey]);

  // All selectable tagPattern options from taxonomy + enabled add-ons
  const tagOptions = useMemo(() => {
    const opts: { tagPattern: string; labelTh: string }[] = [];
    if (resolvedPack?.taxonomy) {
      for (const topic of resolvedPack.taxonomy.topics) {
        if (topic.id === 'agency-specific') continue;
        opts.push({ tagPattern: `${topic.id}.*`, labelTh: topic.nameTh });
        for (const sub of topic.subtopics) {
          opts.push({ tagPattern: sub.id, labelTh: `↳ ${sub.nameTh}` });
        }
      }
    }
    for (const addon of availableAddons) {
      for (const extra of addon.extraTaxonomyTags) {
        opts.push({ tagPattern: extra.id, labelTh: `[Add-on: ${addon.shortNameTh}] ${extra.nameTh}` });
      }
    }
    return opts;
  }, [resolvedPack?.taxonomy, availableAddons]);

  const draftProfile: AgencyProfile = useMemo(() => {
    const cleanName = agencyName.trim() || 'โปรไฟล์หน่วยงานที่สร้างเอง';
    const cleanShort = shortName.trim() || cleanName.slice(0, 22);
    const validUrls: string[] = [];
    if (announcementUrl.trim().startsWith('http')) {
      validUrls.push(announcementUrl.trim());
    }
    return {
      id: slugifyProfileId(cleanShort),
      packId: targetPackId,
      nameTh: cleanName,
      shortNameTh: cleanShort,
      agencyType,
      sourceUrls: validUrls,
      verifiedAt: new Date().toISOString().slice(0, 10),
      sections:
        sections.length > 0
          ? sections
          : [{ id: 'custom-sec-1', labelTh: 'ทุกหัวข้อคลังกลาง', tagPattern: '*', items: 20, scorePerItem: 2 }],
      addons: selectedAddons,
      timeLimitMin: Math.max(15, timeLimitMin),
      passCriteria: {
        overallPercent: Math.max(0, Math.min(100, overallPercent)),
        phaseAPercent: includesPhaseA ? 60 : undefined,
        phaseAEnglishPercent: includesPhaseA ? 50 : undefined,
        descriptionTh: includesPhaseA
          ? `สอบรวม ภาค ก. + ภาค ข. ต้องผ่านเกณฑ์ไม่ต่ำกว่าร้อยละ ${overallPercent} แยกกันทั้งสองภาค`
          : `ต้องได้คะแนนรวม ภาค ข. ไม่ต่ำกว่าร้อยละ ${overallPercent}`,
      },
      includesPhaseA,
      phaseAPackId: 'pak-kor',
      phaseATimeLimitMin: includesPhaseA ? 120 : undefined,
      hasWrittenOrPracticalComponent: false,
      notes: 'สร้างโดยผู้ใช้งานจากข้อความหลักสูตรประกาศรับสมัครผ่านระบบจับคู่คำสำคัญแบบออฟไลน์',
      isCustom: true,
    };
  }, [
    agencyName,
    shortName,
    agencyType,
    announcementUrl,
    sections,
    selectedAddons,
    timeLimitMin,
    overallPercent,
    includesPhaseA,
  ]);

  const feasibility = useMemo(() => {
    if (!resolvedPack || sections.length === 0) return null;
    return checkProfileBankFeasibility(resolvedPack.questions, draftProfile);
  }, [resolvedPack, sections.length, draftProfile]);

  if (loadingPack && !resolvedPack) {
    return <LoadingState message="กำลังโหลดพจนานุกรมคำสำคัญและคลังข้อสอบกลาง..." />;
  }
  if (!resolvedPack || !resolvedPack.keywordDictionary) {
    return <ErrorState message="ไม่พบพจนานุกรมคำสำคัญสำหรับสร้างโปรไฟล์" />;
  }

  const handleAnalyzeSyllabus = () => {
    const parsed = parseSyllabusText(rawSyllabus, resolvedPack.keywordDictionary!);
    setParsedLines(parsed.lines);
    if (parsed.recommendedAddonIds.length > 0) {
      setSelectedAddons((prev) => Array.from(new Set([...prev, ...parsed.recommendedAddonIds])));
    }
    setStep(2);
  };

  const handleProceedToWeights = () => {
    const generated = buildSectionsFromParsedLines(parsedLines, 40, 4);
    setSections(
      generated.length > 0
        ? generated
        : [{ id: 'custom-sec-1', labelTh: 'ความมั่นคงปลอดภัยสารสนเทศ', tagPattern: 'security.*', items: 10, scorePerItem: 4 }],
    );
    setStep(3);
  };

  const handleToggleAddon = (addonId: string) => {
    setSelectedAddons((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId],
    );
  };

  const handleUpdateSection = (idx: number, patch: Partial<ProfileSection>) => {
    setSections((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const handleAddBlankSection = () => {
    setSections((prev) => [
      ...prev,
      {
        id: `custom-sec-${prev.length + 1}`,
        labelTh: 'ระบบเครือข่ายคอมพิวเตอร์',
        tagPattern: 'network.*',
        items: 5,
        scorePerItem: 4,
      },
    ]);
  };

  const handleRemoveSection = (idx: number) => {
    setSections((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveAndActivate = async () => {
    setSaveError(null);
    const parsed = AgencyProfileSchema.safeParse(draftProfile);
    if (!parsed.success) {
      setSaveError(`ข้อมูลโปรไฟล์ไม่ถูกต้อง: ${parsed.error.issues[0]?.message ?? 'กรุณาตรวจสอบข้อมูล'}`);
      return;
    }
    if (feasibility && !feasibility.feasible) {
      setSaveError('จำนวนข้อสอบในบางหมวดเกินกว่าที่มีในคลัง กรุณาลดจำนวนข้อหรือเปิดชุดเสริม Add-on');
      return;
    }

    setSaving(true);
    try {
      await saveCustomProfile(parsed.data);
      selectPackAndProfile(parsed.data.packId, parsed.data.id);
      navigate('/dashboard');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกโปรไฟล์ได้');
      setSaving(false);
    }
  };

  const handleExportDraftJson = () => {
    const json = exportAgencyProfileJson(draftProfile);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `profile-${draftProfile.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalItems = sections.reduce((sum, s) => sum + s.items, 0);
  const totalScore = sections.reduce((sum, s) => sum + s.items * s.scorePerItem, 0);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link to="/profiles">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>กลับหน้าโปรไฟล์หน่วยงาน</span>
          </Link>
        </Button>

        <div className="flex items-center gap-1.5 text-xs">
          {[
            { num: 1, label: '1. วางประกาศ' },
            { num: 2, label: '2. ตรวจแท็กหัวข้อ' },
            { num: 3, label: '3. ปรับสัดส่วนและบันทึก' },
          ].map((s) => (
            <Badge key={s.num} variant={step === s.num ? 'default' : step > s.num ? 'success' : 'outline'}>
              {s.label}
            </Badge>
          ))}
        </div>
      </div>

      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          สร้างโปรไฟล์หน่วยงานเองจากประกาศรับสมัคร
        </h1>
        <p className="text-sm text-muted-foreground">
          วางข้อความขอบเขตหลักสูตร ภาค ข. จากประกาศรับสมัครของหน่วยงานใดก็ได้ ระบบจะจับคู่แท็กหัวข้อด้วยพจนานุกรมภาษาไทย-อังกฤษแบบออฟไลน์ (ไม่ส่งข้อมูลออกนอกเครื่อง)
        </p>
      </div>

      {/* STEP 1: Paste announcement */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>ขั้นตอนที่ 1: ระบุชื่อหน่วยงานและวางข้อความหลักสูตรสอบ</span>
            </CardTitle>
            <CardDescription>
              คัดลอกหัวข้อหลักสูตร ภาค ข. จากไฟล์ PDF ประกาศรับสมัครมาวาง 1 หัวข้อต่อ 1 บรรทัด
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-foreground">ชื่อโปรไฟล์ / หน่วยงาน *</span>
                <input
                  type="text"
                  value={agencyName}
                  onChange={(e) => setAgencyName(e.target.value)}
                  placeholder="เช่น กรมพัฒนาที่ดิน (พ.ศ. 2569) — นักวิชาการคอมพิวเตอร์ปฏิบัติการ"
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-foreground">ชื่อย่อ (แสดงบนแถบด้านบน)</span>
                <input
                  type="text"
                  value={shortName}
                  onChange={(e) => setShortName(e.target.value)}
                  placeholder="เช่น กรมพัฒนาที่ดิน 2569"
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-foreground">ประเภทหน่วยงาน</span>
                <select
                  value={agencyType}
                  onChange={(e) => setAgencyType(e.target.value as AgencyProfile['agencyType'])}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
                >
                  <option value="central-ocsc">ราชการส่วนกลาง (ก.พ.)</option>
                  <option value="local-dla">องค์กรปกครองส่วนท้องถิ่น (อปท./กสถ.)</option>
                  <option value="bma">กรุงเทพมหานคร</option>
                  <option value="university">มหาวิทยาลัย</option>
                  <option value="public-org">องค์การมหาชน</option>
                  <option value="custom">อื่น ๆ / กำหนดเอง</option>
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-foreground">ลิงก์ประกาศรับสมัคร (ไม่บังคับ)</span>
                <input
                  type="url"
                  value={announcementUrl}
                  onChange={(e) => setAnnouncementUrl(e.target.value)}
                  placeholder="https://example.go.th/announcement.pdf"
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="syllabus-textarea" className="text-xs font-semibold text-foreground">
                  ข้อความหลักสูตร ภาค ข. จากประกาศรับสมัคร *
                </label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setRawSyllabus(SAMPLE_SYLLABUS);
                    if (!agencyName) setAgencyName('ตัวอย่างหน่วยงานส่วนกลาง (สร้างเอง)');
                    if (!shortName) setShortName('หน่วยงานตัวอย่าง');
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>โหลดตัวอย่างข้อความประกาศ</span>
                </Button>
              </div>
              <textarea
                id="syllabus-textarea"
                rows={9}
                value={rawSyllabus}
                onChange={(e) => setRawSyllabus(e.target.value)}
                placeholder="วางหัวข้อหลักสูตร ภาค ข. จากประกาศรับสมัคร เช่น&#10;(๑) ความรู้เกี่ยวกับระบบเครือข่ายคอมพิวเตอร์&#10;(๒) ความรู้เกี่ยวกับฐานข้อมูล SQL และ NoSQL&#10;(๓) พระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. ๒๕๖๒"
                className="w-full rounded-xl border border-input bg-background p-3.5 text-sm leading-relaxed text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                disabled={rawSyllabus.trim().length < 5}
                onClick={handleAnalyzeSyllabus}
              >
                <Wand2 className="h-4 w-4" aria-hidden="true" />
                <span>วิเคราะห์และจับคู่หัวข้ออัตโนมัติ</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 2: Review & adjust mapped taxonomy tags */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              ขั้นตอนที่ 2: ตรวจสอบและปรับแท็กหัวข้อที่ระบบจับคู่ได้ ({parsedLines.length} บรรทัด)
            </CardTitle>
            <CardDescription>
              คุณสามารถเปลี่ยนแท็กหัวข้อหรือติ๊กไม่รวมบรรทัดที่ไม่ใช่หัวข้อสอบได้ทันทีก่อนกำหนดน้ำหนักคะแนน
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {parsedLines.map((line, idx) => {
                const conf = CONFIDENCE_META[line.confidence];
                return (
                  <div
                    key={line.lineNumber}
                    className={cn(
                      'space-y-2 rounded-xl border p-3.5',
                      line.includeInProfile ? 'border-border bg-card' : 'border-border/50 bg-muted/40 opacity-65',
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <label className="flex cursor-pointer items-start gap-2.5 text-sm font-medium text-foreground">
                        <input
                          type="checkbox"
                          checked={line.includeInProfile}
                          onChange={(e) =>
                            setParsedLines((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, includeInProfile: e.target.checked } : item,
                              ),
                            )
                          }
                          className="mt-1 h-4 w-4 accent-primary"
                        />
                        <span>{line.cleanedLine}</span>
                      </label>
                      <Badge variant={conf.variant} className="shrink-0">
                        {conf.label}
                      </Badge>
                    </div>

                    <div className="flex flex-col gap-2 pl-6 sm:flex-row sm:items-center">
                      <select
                        aria-label={`เลือกแท็กหัวข้อสำหรับบรรทัดที่ ${line.lineNumber}`}
                        value={line.selectedTagPattern ?? ''}
                        onChange={(e) => {
                          const val = e.target.value || null;
                          const matchedOpt = tagOptions.find((o) => o.tagPattern === val);
                          setParsedLines((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    selectedTagPattern: val,
                                    selectedLabelTh: matchedOpt?.labelTh ?? val ?? 'ไม่ได้เลือก',
                                    includeInProfile: Boolean(val),
                                  }
                                : item,
                            ),
                          );
                        }}
                        className="flex-1 rounded-lg border border-input bg-background px-2.5 py-1.5 text-xs text-foreground"
                      >
                        <option value="">— ยังไม่ได้เลือกหัวข้อ —</option>
                        {line.selectedTagPattern &&
                          !tagOptions.some((o) => o.tagPattern === line.selectedTagPattern) && (
                            <option value={line.selectedTagPattern}>
                              [หลายหัวข้อรวม] {line.selectedLabelTh}
                            </option>
                          )}
                        {tagOptions.map((opt) => (
                          <option key={opt.tagPattern} value={opt.tagPattern}>
                            {opt.labelTh} ({opt.tagPattern})
                          </option>
                        ))}
                      </select>

                      {line.candidates[0]?.matchedTerms.length ? (
                        <span className="text-[11px] text-muted-foreground">
                          คำที่พบ: {line.candidates[0].matchedTerms.slice(0, 3).join(', ')}
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-border pt-4">
              <Button type="button" variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>ย้อนกลับแก้ข้อความ</span>
              </Button>
              <Button type="button" onClick={handleProceedToWeights}>
                <span>ถัดไป: ปรับจำนวนข้อและน้ำหนักคะแนน</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 3: Adjust weights, add-ons, pass criteria & save */}
      {step === 3 && (
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                ขั้นตอนที่ 3: กำหนดจำนวนข้อ คะแนน เวลาสอบ และชุดเสริม (Add-on)
              </CardTitle>
              <CardDescription>
                ระบบตรวจสอบจำนวนข้อสอบที่มีอยู่จริงในคลัง (Core + Add-on) แบบเรียลไทม์เพื่อรับรองว่าจำลองสอบได้โดยไม่ซ้ำข้อ
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Exam parameters */}
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-foreground">เวลาสอบ ภาค ข. (นาที)</span>
                  <input
                    type="number"
                    min={15}
                    max={300}
                    value={timeLimitMin}
                    onChange={(e) => setTimeLimitMin(Number(e.target.value) || 180)}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-foreground">เกณฑ์ผ่านรวม (%)</span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={overallPercent}
                    onChange={(e) => setOverallPercent(Number(e.target.value) || 60)}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  />
                </label>

                <label className="flex cursor-pointer items-center gap-2.5 self-end rounded-lg border border-input bg-secondary/40 px-3 py-2 text-xs font-medium text-foreground">
                  <input
                    type="checkbox"
                    checked={includesPhaseA}
                    onChange={(e) => setIncludesPhaseA(e.target.checked)}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>เปิดโหมดสอบรวม ภาค ก. + ภาค ข.</span>
                </label>
              </div>

              {/* Add-on selector */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-foreground">
                  เลือกชุดข้อสอบเสริมเฉพาะหน่วยงาน (Add-on Modules)
                </div>
                <div className="flex flex-wrap gap-2">
                  {availableAddons.map((addon) => {
                    const active = selectedAddons.includes(addon.id);
                    return (
                      <Button
                        key={addon.id}
                        type="button"
                        size="sm"
                        variant={active ? 'default' : 'outline'}
                        onClick={() => handleToggleAddon(addon.id)}
                      >
                        {active && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                        <span>{addon.shortNameTh}</span>
                      </Button>
                    );
                  })}
                </div>
              </div>

              {/* Section table */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    หมวดข้อสอบ ({sections.length} หมวด • รวม {totalItems} ข้อ • {totalScore} คะแนน)
                  </span>
                  <Button type="button" size="sm" variant="outline" onClick={handleAddBlankSection}>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>เพิ่มหมวดหัวข้อ</span>
                  </Button>
                </div>

                <div className="space-y-2.5">
                  {sections.map((sec, idx) => {
                    const secFeas = feasibility?.sections.find(
                      (f) => f.tagPattern === sec.tagPattern && f.labelTh === sec.labelTh,
                    );
                    const hasShortfall = Boolean(secFeas && secFeas.shortfall > 0);

                    return (
                      <div
                        key={sec.id ?? idx}
                        className={cn(
                          'grid gap-2.5 rounded-xl border p-3 sm:grid-cols-12 sm:items-center',
                          hasShortfall ? 'border-destructive bg-destructive/5' : 'border-border bg-card',
                        )}
                      >
                        <div className="space-y-1.5 sm:col-span-6">
                          <input
                            type="text"
                            value={sec.labelTh}
                            onChange={(e) => handleUpdateSection(idx, { labelTh: e.target.value })}
                            aria-label="ชื่อหมวดหัวข้อ"
                            className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-xs font-medium"
                          />
                          <select
                            value={sec.tagPattern}
                            onChange={(e) => handleUpdateSection(idx, { tagPattern: e.target.value })}
                            aria-label="แท็กหัวข้อ"
                            className="w-full rounded-md border border-input bg-background px-2 py-1 text-[11px] text-muted-foreground"
                          >
                            {!tagOptions.some((o) => o.tagPattern === sec.tagPattern) && (
                              <option value={sec.tagPattern}>{sec.tagPattern}</option>
                            )}
                            {tagOptions.map((o) => (
                              <option key={o.tagPattern} value={o.tagPattern}>
                                {o.labelTh} ({o.tagPattern})
                              </option>
                            ))}
                          </select>
                        </div>

                        <label className="space-y-0.5 text-[11px] sm:col-span-2">
                          <span className="text-muted-foreground">จำนวนข้อ</span>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={sec.items}
                            onChange={(e) =>
                              handleUpdateSection(idx, { items: Math.max(1, Number(e.target.value) || 1) })
                            }
                            className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-xs"
                          />
                        </label>

                        <label className="space-y-0.5 text-[11px] sm:col-span-2">
                          <span className="text-muted-foreground">คะแนน/ข้อ</span>
                          <input
                            type="number"
                            min={1}
                            max={20}
                            value={sec.scorePerItem}
                            onChange={(e) =>
                              handleUpdateSection(idx, {
                                scorePerItem: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-xs"
                          />
                        </label>

                        <div className="flex items-center justify-between gap-2 sm:col-span-2 sm:justify-end">
                          <span
                            className={cn(
                              'text-[11px] font-medium',
                              hasShortfall ? 'text-destructive' : 'text-success',
                            )}
                          >
                            {secFeas
                              ? `คลัง ${secFeas.allocatedWithoutOverlap}/${secFeas.required}`
                              : ''}
                          </span>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            disabled={sections.length <= 1}
                            onClick={() => handleRemoveSection(idx)}
                            aria-label="ลบหมวดนี้"
                          >
                            <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Feasibility status */}
              {feasibility && (
                <div
                  className={cn(
                    'flex items-start gap-2.5 rounded-xl border p-3.5 text-xs',
                    feasibility.feasible
                      ? 'border-success/40 bg-success/10 text-foreground'
                      : 'border-destructive/40 bg-destructive/10 text-destructive',
                  )}
                >
                  {feasibility.feasible ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                  )}
                  <div>
                    {feasibility.feasible ? (
                      <>
                        <strong>พร้อมใช้งาน:</strong> คลังข้อสอบมีโจทย์เพียงพอครบทุกหมวดแบบไม่ซ้ำข้อ (รวม{' '}
                        {feasibility.totalRequired} ข้อ / {totalScore} คะแนน)
                      </>
                    ) : (
                      <>
                        <strong>ข้อสอบในคลังยังไม่เพียงพอสำหรับบางหมวด:</strong> กรุณาลดจำนวนข้อในหมวดที่แสดงกรอบสีแดง หรือเปิดใช้งานชุดเสริม (Add-on) ที่เกี่ยวข้อง
                      </>
                    )}
                  </div>
                </div>
              )}

              {saveError && (
                <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {saveError}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                <Button type="button" variant="outline" onClick={() => setStep(2)}>
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>ย้อนกลับแก้แท็ก</span>
                </Button>

                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={handleExportDraftJson}>
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>ส่งออก JSON</span>
                  </Button>
                  <Button
                    type="button"
                    disabled={saving || Boolean(feasibility && !feasibility.feasible)}
                    onClick={() => void handleSaveAndActivate()}
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    <span>{saving ? 'กำลังบันทึก...' : 'บันทึกและใช้งานโปรไฟล์นี้'}</span>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
