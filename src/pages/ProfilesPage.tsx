import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  GraduationCap,
  Layers,
  PlusCircle,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  exportAgencyProfileJson,
  parseImportedAgencyProfileJson,
} from '@/db/backup';
import { deleteCustomProfile, listCustomProfiles, saveCustomProfile } from '@/db/repository';
import { getProfileMetrics } from '@/packs/profileMetrics';
import {
  getAddonManifest,
  listAvailablePacks,
  listBuiltInProfiles,
} from '@/packs/registry';
import type { AgencyProfile } from '@/packs/schema';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const AGENCY_TYPE_LABEL: Record<AgencyProfile['agencyType'], string> = {
  'central-ocsc': 'ส่วนกลาง (ก.พ.)',
  'local-dla': 'ท้องถิ่น (กสถ./อปท.)',
  bma: 'กรุงเทพมหานคร',
  university: 'มหาวิทยาลัย',
  'public-org': 'องค์การมหาชน',
  custom: 'สร้างเอง',
};

export function ProfilesPage() {
  const navigate = useNavigate();
  const activePackId = useAppStore((s) => s.activePackId);
  const activeProfileByPack = useAppStore((s) => s.activeProfileByPack);
  const setActivePackId = useAppStore((s) => s.setActivePackId);
  const selectPackAndProfile = useAppStore((s) => s.selectPackAndProfile);

  const allPacks = listAvailablePacks();
  const phaseBPacks = allPacks.filter((p) => p.usesProfiles);
  const phaseBPack = phaseBPacks[0];
  const phaseBPackId = phaseBPack?.id ?? 'phase-b-computer-core';

  const builtInProfiles = listBuiltInProfiles(phaseBPackId);
  const customProfiles = useLiveQuery(
    () => listCustomProfiles(phaseBPackId),
    [phaseBPackId],
    [],
  );

  const currentPhaseBProfileId =
    activeProfileByPack[phaseBPackId] ?? phaseBPack?.defaultProfileId ?? 'central-general';

  const [importNotice, setImportNotice] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleActivateProfile = (profile: AgencyProfile) => {
    selectPackAndProfile(profile.packId, profile.id);
    navigate('/dashboard');
  };

  const handleExportProfile = (profile: AgencyProfile) => {
    const json = exportAgencyProfileJson(profile);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `profile-${profile.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const profile = parseImportedAgencyProfileJson(text);
      await saveCustomProfile(profile);
      selectPackAndProfile(profile.packId, profile.id);
      setImportNotice({
        type: 'success',
        message: `นำเข้าโปรไฟล์ "${profile.nameTh}" เรียบร้อยแล้ว และตั้งเป็นโปรไฟล์ที่ใช้งานอยู่`,
      });
    } catch (err) {
      setImportNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'ไม่สามารถอ่านไฟล์โปรไฟล์ JSON ได้',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteCustom = async (profileId: string) => {
    await deleteCustomProfile(profileId);
    if (activePackId === phaseBPackId && currentPhaseBProfileId === profileId) {
      selectPackAndProfile(phaseBPackId, phaseBPack?.defaultProfileId ?? 'central-general');
    }
  };

  const renderProfileCard = (profile: AgencyProfile, isCustomCard: boolean) => {
    const metrics = getProfileMetrics(profile);
    const isActive = activePackId === profile.packId && currentPhaseBProfileId === profile.id;

    return (
      <Card
        key={profile.id}
        className={cn(
          'flex flex-col justify-between transition-shadow hover:shadow-md',
          isActive && 'border-2 border-primary ring-1 ring-primary/20',
        )}
      >
        <CardHeader className="space-y-2 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={isCustomCard ? 'warning' : 'secondary'}>
                {AGENCY_TYPE_LABEL[profile.agencyType]}
              </Badge>
              {profile.includesPhaseA && (
                <Badge variant="default">รวม ภาค ก. + ภาค ข.</Badge>
              )}
              {profile.hasWrittenOrPracticalComponent && (
                <Badge variant="outline">มีแนวอัตนัย/ปฏิบัติการ</Badge>
              )}
            </div>
            {isActive && (
              <Badge variant="success">
                <CheckCircle2 className="mr-1 h-3 w-3" /> กำลังใช้งาน
              </Badge>
            )}
          </div>

          <CardTitle className="text-base leading-snug">{profile.nameTh}</CardTitle>
          <CardDescription className="text-xs leading-relaxed">
            {profile.notes || profile.passCriteria.descriptionTh}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3.5 pt-0">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-secondary/50 px-3 py-2 text-xs text-muted-foreground">
            <span>
              <strong className="text-foreground">{metrics.totalItems}</strong> ข้อ ({metrics.totalScore}{' '}
              คะแนน)
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <strong className="text-foreground">{profile.timeLimitMin}</strong> นาที
            </span>
            <span>
              ผ่าน ≥ <strong className="text-foreground">{profile.passCriteria.overallPercent}%</strong>
            </span>
          </div>

          {profile.addons.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-muted-foreground">ชุดเสริม (Add-on):</span>
              {profile.addons.map((addonId) => {
                const manifest = getAddonManifest(addonId);
                return (
                  <Badge key={addonId} variant="outline">
                    {manifest?.shortNameTh ?? addonId}
                  </Badge>
                );
              })}
            </div>
          )}

          <div className="space-y-1 text-xs text-muted-foreground">
            <div className="font-medium text-foreground">หมวดหัวข้อ ({profile.sections.length} หมวด):</div>
            <div className="flex flex-wrap gap-1">
              {profile.sections.slice(0, 5).map((s, idx) => (
                <span
                  key={s.id ?? idx}
                  className="rounded-md border border-border bg-background px-2 py-0.5 text-[11px]"
                >
                  {s.labelTh.length > 26 ? `${s.labelTh.slice(0, 26)}…` : s.labelTh} ({s.items})
                </span>
              ))}
              {profile.sections.length > 5 && (
                <span className="rounded-md px-1.5 py-0.5 text-[11px] text-muted-foreground">
                  +{profile.sections.length - 5} หมวด
                </span>
              )}
            </div>
          </div>

          {profile.sourceUrls.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
              <span>อ้างอิงประกาศทางการ:</span>
              {profile.sourceUrls.slice(0, 2).map((url, i) => (
                <a
                  key={url}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 text-primary hover:underline"
                >
                  <span>ประกาศ #{i + 1}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              ))}
              <span>(ตรวจล่าสุด {profile.verifiedAt})</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <Button
              type="button"
              size="sm"
              className="flex-1"
              variant={isActive ? 'secondary' : 'default'}
              onClick={() => handleActivateProfile(profile)}
            >
              <span>{isActive ? 'เปิดหน้าหลักด้วยโปรไฟล์นี้' : 'เลือกใช้โปรไฟล์นี้'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handleExportProfile(profile)}
              title="ส่งออกโปรไฟล์เป็นไฟล์ JSON"
              aria-label={`ส่งออกโปรไฟล์ ${profile.shortNameTh} เป็น JSON`}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>

            {isCustomCard && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => void handleDeleteCustom(profile.id)}
                title="ลบโปรไฟล์ที่สร้างเอง"
                aria-label={`ลบโปรไฟล์ ${profile.shortNameTh}`}
              >
                <Trash2 className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            เลือกภาคสอบ ตำแหน่ง และโปรไฟล์หน่วยงาน
          </h1>
          <p className="text-sm text-muted-foreground">
            สลับระหว่าง ภาค ก. และ ภาค ข. นักวิชาการคอมพิวเตอร์ปฏิบัติการ พร้อมปรับสัดส่วนข้อสอบ แดชบอร์ด และจำลองสอบให้ตรงกับหน่วยงานที่สมัคร
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>นำเข้าโปรไฟล์ JSON</span>
          </Button>
          <Button asChild size="sm">
            <Link to="/profiles/builder">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>สร้างโปรไฟล์จากประกาศรับสมัคร</span>
            </Link>
          </Button>
        </div>
      </div>

      {importNotice && (
        <div
          className={cn(
            'rounded-xl border px-4 py-3 text-sm',
            importNotice.type === 'success'
              ? 'border-success/40 bg-success/10 text-foreground'
              : 'border-destructive/40 bg-destructive/10 text-destructive',
          )}
        >
          {importNotice.message}
        </div>
      )}

      {/* Pack Switcher: Phase A vs Phase B */}
      <section className="grid gap-4 md:grid-cols-2">
        {allPacks.map((p) => {
          const isCurrentPack = activePackId === p.id;
          return (
            <Card
              key={p.id}
              className={cn(
                'transition-colors',
                isCurrentPack && 'border-2 border-primary bg-primary/5',
              )}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={p.type === 'phase-a' ? 'default' : 'warning'}>
                    {p.type === 'phase-a' ? 'ภาค ก. (ส่วนกลาง)' : 'ภาค ข. (เฉพาะตำแหน่ง)'}
                  </Badge>
                  {isCurrentPack && <Badge variant="success">ชุดข้อสอบปัจจุบัน</Badge>}
                </div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  {p.type === 'phase-a' ? (
                    <GraduationCap className="h-5 w-5 text-primary" aria-hidden="true" />
                  ) : (
                    <Layers className="h-5 w-5 text-primary" aria-hidden="true" />
                  )}
                  <span>{p.name}</span>
                </CardTitle>
                <CardDescription className="text-xs leading-relaxed">
                  {p.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  type="button"
                  size="sm"
                  variant={isCurrentPack ? 'secondary' : 'default'}
                  onClick={() => {
                    setActivePackId(p.id);
                    if (p.type === 'phase-a') navigate('/dashboard');
                  }}
                >
                  <span>
                    {p.type === 'phase-a'
                      ? 'สลับไปเตรียมสอบ ภาค ก.'
                      : 'ใช้งานชุดข้อสอบ ภาค ข. คอมพิวเตอร์'}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </section>

      {/* Built-in Agency Profiles for Phase B Computer */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
              <Building2 className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>โปรไฟล์หน่วยงานมาตรฐาน (นักวิชาการคอมพิวเตอร์ปฏิบัติการ)</span>
            </h2>
            <p className="text-xs text-muted-foreground">
              สังเคราะห์จากประกาศรับสมัครราชการจริง พ.ศ. 2566–2569 พร้อมชุดข้อสอบเสริมเฉพาะหน่วยงานอัตโนมัติ
            </p>
          </div>
          <Badge variant="outline">{builtInProfiles.length} โปรไฟล์พร้อมใช้</Badge>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {builtInProfiles.map((profile) => renderProfileCard(profile, false))}
        </div>
      </section>

      {/* User's Custom Profiles */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
              <Sparkles className="h-5 w-5 text-warning" aria-hidden="true" />
              <span>โปรไฟล์หน่วยงานที่คุณสร้างเอง ({customProfiles.length})</span>
            </h2>
            <p className="text-xs text-muted-foreground">
              จัดเก็บในเครื่องของคุณ (IndexedDB) สามารถส่งออกเป็นไฟล์ JSON เพื่อแบ่งปันหรือย้ายเครื่องได้
            </p>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/profiles/builder">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>สร้างโปรไฟล์ใหม่</span>
            </Link>
          </Button>
        </div>

        {customProfiles.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
              <p className="max-w-md text-sm text-muted-foreground">
                ยังไม่มีโปรไฟล์ที่สร้างเอง — คุณสามารถวางข้อความหลักสูตรจากประกาศรับสมัครของกรม/เทศบาล/มหาวิทยาลัยใดก็ได้เพื่อให้ระบบจับคู่แท็กหัวข้อให้ทันทีแบบออฟไลน์
              </p>
              <Button asChild size="sm">
                <Link to="/profiles/builder">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>เริ่มสร้างโปรไฟล์จากประกาศรับสมัคร</span>
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {customProfiles.map((profile) => renderProfileCard(profile, true))}
          </div>
        )}
      </section>
    </div>
  );
}
