import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { listCustomProfiles } from '@/db/repository';
import { resolvePackWithProfile } from '@/packs/profileResolver';
import { getPackManifest, listAvailablePacks, listBuiltInProfiles } from '@/packs/registry';
import type {
  AgencyProfile,
  BlueprintLevel,
  LoadedExamPack,
  PackManifest,
} from '@/packs/schema';
import { useAppStore } from '@/store/useAppStore';

export interface UseActiveExamPackResult {
  pack: LoadedExamPack | null;
  manifest: PackManifest | undefined;
  allPacks: PackManifest[];
  selectedLevel: BlueprintLevel | undefined;
  activeProfile: AgencyProfile | null;
  builtInProfiles: AgencyProfile[];
  customProfiles: AgencyProfile[];
  allProfiles: AgencyProfile[];
  isLoading: boolean;
  error: string | null;
}

export function useActiveExamPack(): UseActiveExamPackResult {
  const activePackId = useAppStore((s) => s.activePackId);
  const selectedLevelByPack = useAppStore((s) => s.selectedLevelByPack);
  const activeProfileByPack = useAppStore((s) => s.activeProfileByPack);

  const allPacks = listAvailablePacks();
  const manifest = getPackManifest(activePackId) ?? allPacks[0];
  const resolvedPackId = manifest?.id ?? activePackId;

  const builtInProfiles = useMemo(
    () => (manifest?.usesProfiles ? listBuiltInProfiles(resolvedPackId) : []),
    [manifest?.usesProfiles, resolvedPackId],
  );

  const customProfiles = useLiveQuery(
    () => (manifest?.usesProfiles ? listCustomProfiles(resolvedPackId) : Promise.resolve([])),
    [manifest?.usesProfiles, resolvedPackId],
    [],
  );

  const allProfiles = useMemo(
    () => [...builtInProfiles, ...customProfiles],
    [builtInProfiles, customProfiles],
  );

  const activeProfile = useMemo(() => {
    if (!manifest?.usesProfiles) return null;
    const requestedId = activeProfileByPack[resolvedPackId] ?? manifest.defaultProfileId;
    return (
      allProfiles.find((p) => p.id === requestedId) ??
      allProfiles[0] ??
      null
    );
  }, [manifest?.usesProfiles, manifest?.defaultProfileId, activeProfileByPack, resolvedPackId, allProfiles]);

  const activeProfileKey = activeProfile
    ? `${activeProfile.id}:${activeProfile.addons.join(',')}:${activeProfile.verifiedAt}:${activeProfile.sections.length}`
    : 'none';

  const [pack, setPack] = useState<LoadedExamPack | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    resolvePackWithProfile(resolvedPackId, activeProfile)
      .then((loaded) => {
        if (!cancelled) {
          setPack(loaded);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดชุดข้อสอบได้');
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedPackId, activeProfileKey]);

  const selectedLevelId =
    selectedLevelByPack[resolvedPackId] ?? pack?.blueprint.defaultLevelId ?? 'bachelor';
  const selectedLevel =
    pack?.blueprint.levels.find((l) => l.id === selectedLevelId) ?? pack?.blueprint.levels[0];

  return {
    pack,
    manifest,
    allPacks,
    selectedLevel,
    activeProfile,
    builtInProfiles,
    customProfiles,
    allProfiles,
    isLoading,
    error,
  };
}
