import { useEffect, useState } from 'react';
import { getPackManifest, listAvailablePacks, loadExamPack } from '@/packs/registry';
import type { BlueprintLevel, LoadedExamPack, PackManifest } from '@/packs/schema';
import { useAppStore } from '@/store/useAppStore';

export interface UseActiveExamPackResult {
  pack: LoadedExamPack | null;
  manifest: PackManifest | undefined;
  allPacks: PackManifest[];
  selectedLevel: BlueprintLevel | undefined;
  isLoading: boolean;
  error: string | null;
}

export function useActiveExamPack(): UseActiveExamPackResult {
  const activePackId = useAppStore((s) => s.activePackId);
  const selectedLevelByPack = useAppStore((s) => s.selectedLevelByPack);
  const allPacks = listAvailablePacks();
  const manifest = getPackManifest(activePackId) ?? allPacks[0];

  const [pack, setPack] = useState<LoadedExamPack | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const resolvedPackId = manifest?.id ?? activePackId;

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    loadExamPack(resolvedPackId)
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
  }, [resolvedPackId]);

  const selectedLevelId =
    selectedLevelByPack[resolvedPackId] ?? pack?.blueprint.defaultLevelId ?? 'bachelor';
  const selectedLevel =
    pack?.blueprint.levels.find((l) => l.id === selectedLevelId) ?? pack?.blueprint.levels[0];

  return {
    pack,
    manifest,
    allPacks,
    selectedLevel,
    isLoading,
    error,
  };
}
