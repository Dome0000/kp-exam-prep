import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Building2, ChevronRight, Layers } from 'lucide-react';
import { listCustomProfiles } from '@/db/repository';
import { getBuiltInProfile, getPackManifest, listAvailablePacks } from '@/packs/registry';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';

export function ProfileSummaryBadge({ className }: { className?: string }) {
  const activePackId = useAppStore((s) => s.activePackId);
  const activeProfileByPack = useAppStore((s) => s.activeProfileByPack);

  const manifest = getPackManifest(activePackId) ?? listAvailablePacks()[0];
  const resolvedPackId = manifest?.id ?? activePackId;

  const customProfiles = useLiveQuery(
    () => (manifest?.usesProfiles ? listCustomProfiles(resolvedPackId) : Promise.resolve([])),
    [manifest?.usesProfiles, resolvedPackId],
    [],
  );

  if (!manifest) return null;

  const isPhaseB = manifest.type === 'phase-b';
  const requestedProfileId = activeProfileByPack[resolvedPackId] ?? manifest.defaultProfileId;
  const activeProfile =
    isPhaseB && requestedProfileId
      ? (getBuiltInProfile(requestedProfileId) ??
        customProfiles.find((c) => c.id === requestedProfileId) ??
        null)
      : null;

  const label =
    isPhaseB && activeProfile
      ? `ภาค ข. • ${activeProfile.shortNameTh}`
      : manifest.shortName;

  return (
    <Link
      to="/profiles"
      title="เปลี่ยนภาคสอบ ตำแหน่ง หรือโปรไฟล์หน่วยงาน"
      className={cn(
        'inline-flex max-w-[280px] items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-secondary',
        className,
      )}
    >
      {isPhaseB ? (
        <Building2 className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
      ) : (
        <Layers className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
      )}
      <span className="truncate">{label}</span>
      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  );
}
