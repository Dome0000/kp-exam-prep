import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Download,
  Info,
  Moon,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { useActiveExamPack } from '@/hooks/useExamPack';
import { exportProgressBackup, importProgressBackup } from '@/db/backup';
import { clearAllUserData } from '@/db/repository';
import {
  useAppStore,
  type FontSizePreference,
  type ThemePreference,
} from '@/store/useAppStore';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';

export function SettingsPage() {
  const { pack, selectedLevel } = useActiveExamPack();
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const fontSize = useAppStore((s) => s.fontSize);
  const setFontSize = useAppStore((s) => s.setFontSize);
  const setSelectedLevel = useAppStore((s) => s.setSelectedLevel);
  const targetExamDate = useAppStore((s) => s.targetExamDate);
  const setTargetExamDate = useAppStore((s) => s.setTargetExamDate);
  const dailyGoalItems = useAppStore((s) => s.dailyGoalItems);
  const setDailyGoalItems = useAppStore((s) => s.setDailyGoalItems);
  const verifiedOnly = useAppStore((s) => s.verifiedOnlyPractice);
  const setVerifiedOnly = useAppStore((s) => s.setVerifiedOnlyPractice);
  const resetOnboarding = useAppStore((s) => s.resetOnboarding);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const handleExport = async () => {
    try {
      const json = await exportProgressBackup();
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `kp-exam-prep-backup-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatusMessage({
        type: 'success',
        text: 'ส่งออกไฟล์สำรองข้อมูลความก้าวหน้าเรียบร้อยแล้ว',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'ไม่สามารถส่งออกข้อมูลได้',
      });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const summary = await importProgressBackup(text);
      setStatusMessage({
        type: 'success',
        text: `นำเข้าข้อมูลสำเร็จ (บทเรียน ${summary.lessons}, การทำโจทย์ ${summary.attempts}, คิว SRS ${summary.srsCards}, จำลองสอบ ${summary.mockExams})`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'ไม่สามารถนำเข้าไฟล์สำรองข้อมูลได้',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleReset = async () => {
    await clearAllUserData();
    resetOnboarding();
    setResetOpen(false);
    setStatusMessage({
      type: 'success',
      text: 'ล้างข้อมูลความก้าวหน้าทั้งหมดเรียบร้อยแล้ว',
    });
  };

  const themeOptions: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
    { value: 'light', label: 'โหมดสว่าง', icon: Sun },
    { value: 'dark', label: 'โหมดมืด', icon: Moon },
    { value: 'system', label: 'ตามระบบอุปกรณ์', icon: Info },
  ];

  const fontOptions: Array<{ value: FontSizePreference; label: string }> = [
    { value: 'normal', label: 'ปกติ' },
    { value: 'large', label: 'ใหญ่' },
    { value: 'xlarge', label: 'ใหญ่มาก' },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">การตั้งค่าและจัดการข้อมูล</h1>
        <p className="text-sm text-muted-foreground">
          ตั้งค่าวันสอบเป้าหมาย การแสดงผล และสำรองหรือกู้คืนข้อมูลจาก IndexedDB ในเครื่องของคุณ
        </p>
      </div>

      {statusMessage && (
        <div
          role="status"
          className={
            statusMessage.type === 'success'
              ? 'flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-4 text-sm text-success'
              : 'flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive'
          }
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Goal & Exam Date */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">เป้าหมายการสอบ</CardTitle>
          <CardDescription>ปรับวันสอบเป้าหมายและเป้าหมายการฝึกทำโจทย์รายวัน</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm">
              <span className="flex items-center gap-1.5 font-medium text-foreground">
                <Calendar className="h-4 w-4 text-primary" />
                วันสอบเป้าหมาย
              </span>
              <input
                type="date"
                value={targetExamDate ?? ''}
                onChange={(e) => setTargetExamDate(e.target.value || null)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
              />
            </label>

            <div className="space-y-1.5 text-sm">
              <div className="font-medium text-foreground">เป้าหมายฝึกต่อวัน</div>
              <div className="flex flex-wrap gap-2">
                {[10, 15, 25, 40].map((n) => (
                  <Button
                    key={n}
                    type="button"
                    size="sm"
                    variant={dailyGoalItems === n ? 'default' : 'outline'}
                    onClick={() => setDailyGoalItems(n)}
                  >
                    {n} ข้อ
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <Button asChild variant="outline" size="sm">
            <Link to="/onboarding">
              <Sparkles className="h-4 w-4" />
              <span>เปิดหน้าตั้งเป้าหมายและสอบวัดระดับใหม่</span>
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* Appearance & Accessibility */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">การแสดงผลและความสบายตาในการอ่าน</CardTitle>
          <CardDescription>รองรับการอ่านบทความยาวและการทำข้อสอบจับเวลา 3 ชั่วโมง</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <div className="text-sm font-medium text-foreground">ธีมสีหน้าจอ</div>
            <div className="flex flex-wrap gap-2">
              {themeOptions.map((opt) => {
                const Icon = opt.icon;
                return (
                  <Button
                    key={opt.value}
                    type="button"
                    size="sm"
                    variant={theme === opt.value ? 'default' : 'outline'}
                    onClick={() => setTheme(opt.value)}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{opt.label}</span>
                  </Button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
              <Type className="h-4 w-4" aria-hidden="true" />
              <span>ขนาดตัวอักษร</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {fontOptions.map((opt) => (
                <Button
                  key={opt.value}
                  type="button"
                  size="sm"
                  variant={fontSize === opt.value ? 'default' : 'outline'}
                  onClick={() => setFontSize(opt.value)}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Level & Verification Filter */}
      {pack && selectedLevel && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">ระดับการสอบและคลังข้อสอบ</CardTitle>
            <CardDescription>
              เลือกระดับวุฒิการศึกษาที่ใช้ประเมินเกณฑ์ผ่านของ {pack.manifest.shortName}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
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

            <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-secondary/40 p-4">
              <div className="space-y-0.5">
                <div className="text-sm font-semibold text-foreground">
                  ฝึกทำโจทย์เฉพาะข้อที่ตรวจสอบความถูกต้องแล้ว
                </div>
                <div className="text-xs text-muted-foreground">
                  เมื่อเปิดใช้งาน โหมดฝึกทำโจทย์จะซ่อนข้อกฎหมายที่มีสถานะ &ldquo;รอตรวจสอบความถูกต้องทางกฎหมาย&rdquo;
                </div>
              </div>
              <Switch
                checked={verifiedOnly}
                onCheckedChange={setVerifiedOnly}
                aria-label="ฝึกทำโจทย์เฉพาะข้อที่ตรวจสอบแล้ว"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Backup & Reset */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">สำรองและกู้คืนข้อมูลความก้าวหน้า (JSON)</CardTitle>
          <CardDescription>
            ข้อมูลการเรียนทั้งหมดจัดเก็บไว้ในเครื่องของคุณ (IndexedDB) ไม่มีการส่งข้อมูลไปยังเซิร์ฟเวอร์ภายนอก
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2.5">
          <Button type="button" variant="outline" onClick={() => void handleExport()}>
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>ส่งออกข้อมูลสำรอง (.json)</span>
          </Button>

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
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>นำเข้าข้อมูลสำรอง (.json)</span>
          </Button>

          <Button type="button" variant="destructive" onClick={() => setResetOpen(true)}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>ล้างข้อมูลทั้งหมด</span>
          </Button>
        </CardContent>
      </Card>

      {/* Disclaimer */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-base">ข้อจำกัดความรับผิดชอบ</CardTitle>
            <Badge variant="secondary">รองรับการใช้งานออฟไลน์ (PWA)</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-xs text-muted-foreground">
          <p className="thai-prose font-medium text-foreground">
            เว็บไซต์นี้ไม่ใช่เว็บไซต์ทางการของสำนักงาน ก.พ.
          </p>
          <p className="thai-prose">
            ข้อสอบและบทเรียนทั้งหมดจัดทำขึ้นใหม่เพื่อการศึกษาและฝึกฝนด้วยตนเอง มิใช่ข้อสอบจริงของสำนักงาน ก.พ.
            สำหรับข้อสอบกฎหมายที่มีสถานะ &ldquo;รอตรวจสอบความถูกต้องทางกฎหมาย&rdquo; โปรดตรวจสอบกับตัวบทกฎหมายฉบับปรับปรุงล่าสุดควบคู่ไปด้วย
          </p>
        </CardContent>
      </Card>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ยืนยันการล้างข้อมูลความก้าวหน้าทั้งหมด</DialogTitle>
            <DialogDescription>
              ประวัติการเรียน คลังข้อที่ทำผิด คิว SM-2 บุ๊กมาร์ก และผลจำลองสอบทั้งหมดจะถูกลบอย่างถาวร แนะนำให้ส่งออกไฟล์สำรองข้อมูลก่อนดำเนินการ
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setResetOpen(false)}>
              ยกเลิก
            </Button>
            <Button type="button" variant="destructive" onClick={() => void handleReset()}>
              ยืนยันล้างข้อมูลทั้งหมด
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
