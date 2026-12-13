import type { AgencyProfile, LoadedAddon, LoadedExamPack } from './schema';
import { loadAddon, loadExamPack } from './registry';
import { mergePackWithAddons } from './profileMetrics';

export * from './profileMetrics';

export async function resolvePackWithProfile(
  corePackOrId: LoadedExamPack | string,
  profile?: AgencyProfile | null,
): Promise<LoadedExamPack> {
  const corePack =
    typeof corePackOrId === 'string' ? await loadExamPack(corePackOrId) : corePackOrId;
  if (!profile) return corePack;
  const loadedAddons: LoadedAddon[] = [];
  for (const addonId of profile.addons) {
    try {
      const addon = await loadAddon(addonId);
      loadedAddons.push(addon);
    } catch {
      // Gracefully skip unknown addon IDs (e.g., imported custom profile referencing an addon not installed)
    }
  }
  return mergePackWithAddons(corePack, loadedAddons, profile);
}
