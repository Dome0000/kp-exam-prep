import { parseLessonMarkdown } from './markdown';
import {
  AddonManifestSchema,
  AgencyProfileSchema,
  ExamBlueprintSchema,
  FlashcardsFileSchema,
  KeywordDictionarySchema,
  PackManifestSchema,
  PassageGroupsFileSchema,
  QuestionsFileSchema,
  TaxonomyFileSchema,
  WrittenQuestionsFileSchema,
  type AddonManifest,
  type AgencyProfile,
  type KeywordDictionary,
  type LawFlashcard,
  type LoadedAddon,
  type LoadedExamPack,
  type PackManifest,
  type ParsedLesson,
  type PassageGroup,
  type Question,
  type TaxonomyFile,
  type WrittenQuestion,
} from './schema';

/**
 * Exam Pack, Add-on Module & Agency Profile Plugin Registry.
 *
 * Dropping a new folder under:
 * - `content/packs/<pack-id>/`
 * - `content/addons/<addon-id>/`
 * - `content/profiles/<group>/<profile-id>.json`
 * automatically makes it discoverable in the app with ZERO core code changes.
 */

const manifestModules = import.meta.glob<{ default: unknown }>(
  '../../content/packs/*/manifest.json',
  { eager: true },
);
const blueprintModules = import.meta.glob<{ default: unknown }>(
  '../../content/packs/*/blueprint.json',
);
const taxonomyModules = import.meta.glob<{ default: unknown }>(
  '../../content/packs/*/taxonomy.json',
);
const keywordDictModules = import.meta.glob<{ default: unknown }>(
  '../../content/packs/*/keyword-dictionary.json',
);
const passageModules = import.meta.glob<{ default: unknown }>(
  '../../content/packs/*/passages.json',
);
const passageDirModules = import.meta.glob<{ default: unknown }>(
  '../../content/packs/*/passages/*.json',
);
const flashcardModules = import.meta.glob<{ default: unknown }>(
  '../../content/packs/*/flashcards.json',
);
const lessonModules = import.meta.glob<string>('../../content/packs/*/lessons/*.md', {
  query: '?raw',
  import: 'default',
});
const questionModules = import.meta.glob<{ default: unknown }>(
  '../../content/packs/*/questions/*.json',
);
const writtenModules = import.meta.glob<{ default: unknown }>(
  '../../content/packs/*/written/*.json',
);

// Add-on module globs
const addonManifestModules = import.meta.glob<{ default: unknown }>(
  '../../content/addons/*/manifest.json',
  { eager: true },
);
const addonQuestionModules = import.meta.glob<{ default: unknown }>(
  '../../content/addons/*/questions/*.json',
);
const addonWrittenModules = import.meta.glob<{ default: unknown }>(
  '../../content/addons/*/written/*.json',
);
const addonLessonModules = import.meta.glob<string>('../../content/addons/*/lessons/*.md', {
  query: '?raw',
  import: 'default',
});
const addonFlashcardModules = import.meta.glob<{ default: unknown }>(
  '../../content/addons/*/flashcards.json',
);

// Agency profile globs (eagerly loaded — tiny JSON metadata files)
const profileModules = import.meta.glob<{ default: unknown }>(
  '../../content/profiles/*/*.json',
  { eager: true },
);

function extractPackId(modulePath: string): string | null {
  const match = /\/content\/packs\/([^/]+)\//.exec(modulePath.replace(/\\/g, '/'));
  return match?.[1] ?? null;
}

function extractAddonId(modulePath: string): string | null {
  const match = /\/content\/addons\/([^/]+)\//.exec(modulePath.replace(/\\/g, '/'));
  return match?.[1] ?? null;
}

const packManifests: PackManifest[] = Object.entries(manifestModules)
  .map(([path, mod]) => {
    const parsed = PackManifestSchema.safeParse(mod.default);
    if (!parsed.success) {
      throw new Error(`Invalid manifest.json at ${path}: ${parsed.error.message}`);
    }
    return parsed.data;
  })
  .sort((a, b) => {
    if (a.type === 'phase-a' && b.type !== 'phase-a') return -1;
    if (b.type === 'phase-a' && a.type !== 'phase-a') return 1;
    return a.name.localeCompare(b.name, 'th');
  });

const addonManifests: AddonManifest[] = Object.entries(addonManifestModules)
  .map(([path, mod]) => {
    const parsed = AddonManifestSchema.safeParse(mod.default);
    if (!parsed.success) {
      throw new Error(`Invalid addon manifest.json at ${path}: ${parsed.error.message}`);
    }
    return parsed.data;
  })
  .sort((a, b) => a.nameTh.localeCompare(b.nameTh, 'th'));

const builtInProfiles: AgencyProfile[] = Object.entries(profileModules)
  .map(([path, mod]) => {
    const parsed = AgencyProfileSchema.safeParse(mod.default);
    if (!parsed.success) {
      throw new Error(`Invalid profile JSON at ${path}: ${parsed.error.message}`);
    }
    return { ...parsed.data, isCustom: false };
  })
  .sort((a, b) => {
    // Keep general & local baselines near the top
    const order = ['central-general', 'local-dla'];
    const ai = order.indexOf(a.id);
    const bi = order.indexOf(b.id);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return a.nameTh.localeCompare(b.nameTh, 'th');
  });

const packCache = new Map<string, Promise<LoadedExamPack>>();
const addonCache = new Map<string, Promise<LoadedAddon>>();

export function listAvailablePacks(): PackManifest[] {
  return packManifests;
}

export function getPackManifest(packId: string): PackManifest | undefined {
  return packManifests.find((p) => p.id === packId);
}

export function listAvailableAddons(targetPackId?: string): AddonManifest[] {
  if (!targetPackId) return addonManifests;
  return addonManifests.filter((a) => a.targetPackId === targetPackId);
}

export function getAddonManifest(addonId: string): AddonManifest | undefined {
  return addonManifests.find((a) => a.id === addonId);
}

export function listBuiltInProfiles(packId?: string): AgencyProfile[] {
  if (!packId) return builtInProfiles;
  return builtInProfiles.filter((p) => p.packId === packId);
}

export function getBuiltInProfile(profileId: string): AgencyProfile | undefined {
  return builtInProfiles.find((p) => p.id === profileId);
}

export async function loadAddon(addonId: string): Promise<LoadedAddon> {
  const cached = addonCache.get(addonId);
  if (cached) return cached;

  const manifest = getAddonManifest(addonId);
  if (!manifest) {
    throw new Error(`Add-on module "${addonId}" not found in content/addons/`);
  }

  const promise = (async (): Promise<LoadedAddon> => {
    const qEntries = Object.entries(addonQuestionModules)
      .filter(([path]) => extractAddonId(path) === addonId)
      .sort(([a], [b]) => a.localeCompare(b));
    const qChunks = await Promise.all(
      qEntries.map(async ([, loader]) => QuestionsFileSchema.parse((await loader()).default)),
    );

    const wEntries = Object.entries(addonWrittenModules)
      .filter(([path]) => extractAddonId(path) === addonId)
      .sort(([a], [b]) => a.localeCompare(b));
    const wChunks = await Promise.all(
      wEntries.map(async ([, loader]) => WrittenQuestionsFileSchema.parse((await loader()).default)),
    );

    const lEntries = Object.entries(addonLessonModules)
      .filter(([path]) => extractAddonId(path) === addonId)
      .sort(([a], [b]) => a.localeCompare(b));
    const lessons: ParsedLesson[] = (
      await Promise.all(
        lEntries.map(async ([path, loader]) => parseLessonMarkdown(await loader(), path)),
      )
    ).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

    const fcLoader = Object.entries(addonFlashcardModules).find(
      ([path]) => extractAddonId(path) === addonId,
    )?.[1];
    const flashcards: LawFlashcard[] = fcLoader
      ? FlashcardsFileSchema.parse((await fcLoader()).default)
      : [];

    return {
      manifest,
      questions: qChunks.flat(),
      writtenQuestions: wChunks.flat(),
      lessons,
      flashcards,
    };
  })();

  addonCache.set(addonId, promise);
  return promise;
}

export async function loadExamPack(packId: string): Promise<LoadedExamPack> {
  const cached = packCache.get(packId);
  if (cached) return cached;

  const manifest = getPackManifest(packId);
  if (!manifest) {
    throw new Error(`Exam pack "${packId}" not found in content/packs/`);
  }

  const promise = (async (): Promise<LoadedExamPack> => {
    const blueprintLoader = Object.entries(blueprintModules).find(
      ([path]) => extractPackId(path) === packId,
    )?.[1];

    if (!blueprintLoader) {
      throw new Error(`Missing blueprint.json for pack "${packId}"`);
    }
    const blueprintMod = await blueprintLoader();
    const blueprint = ExamBlueprintSchema.parse(blueprintMod.default);

    // Optional taxonomy.json
    const taxonomyLoader = Object.entries(taxonomyModules).find(
      ([path]) => extractPackId(path) === packId,
    )?.[1];
    const taxonomy: TaxonomyFile | undefined = taxonomyLoader
      ? TaxonomyFileSchema.parse((await taxonomyLoader()).default)
      : undefined;

    // Optional keyword-dictionary.json
    const dictLoader = Object.entries(keywordDictModules).find(
      ([path]) => extractPackId(path) === packId,
    )?.[1];
    const keywordDictionary: KeywordDictionary | undefined = dictLoader
      ? KeywordDictionarySchema.parse((await dictLoader()).default)
      : undefined;

    // Optional passages.json and optional passages/*.json
    const passageLoader = Object.entries(passageModules).find(
      ([path]) => extractPackId(path) === packId,
    )?.[1];
    const matchingPassageFiles = Object.entries(passageDirModules)
      .filter(([path]) => extractPackId(path) === packId)
      .sort(([a], [b]) => a.localeCompare(b));

    const passageChunks: PassageGroup[][] = [];
    if (passageLoader) {
      const mod = await passageLoader();
      passageChunks.push(PassageGroupsFileSchema.parse(mod.default));
    }
    if (matchingPassageFiles.length > 0) {
      const dirChunks = await Promise.all(
        matchingPassageFiles.map(async ([, loader]) => {
          const mod = await loader();
          return PassageGroupsFileSchema.parse(mod.default);
        }),
      );
      passageChunks.push(...dirChunks);
    }
    const passages: PassageGroup[] = passageChunks.flat();

    // Optional flashcards.json
    const flashcardLoader = Object.entries(flashcardModules).find(
      ([path]) => extractPackId(path) === packId,
    )?.[1];
    let flashcards: LawFlashcard[] = [];
    if (flashcardLoader) {
      const mod = await flashcardLoader();
      flashcards = FlashcardsFileSchema.parse(mod.default);
    }

    // Markdown lessons
    const matchingLessons = Object.entries(lessonModules)
      .filter(([path]) => extractPackId(path) === packId)
      .sort(([a], [b]) => a.localeCompare(b));

    const lessons: ParsedLesson[] = (
      await Promise.all(
        matchingLessons.map(async ([path, loader]) => {
          const raw = await loader();
          return parseLessonMarkdown(raw, path);
        }),
      )
    ).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

    // Objective Question banks
    const matchingQuestions = Object.entries(questionModules)
      .filter(([path]) => extractPackId(path) === packId)
      .sort(([a], [b]) => a.localeCompare(b));

    const questionChunks = await Promise.all(
      matchingQuestions.map(async ([, loader]) => {
        const mod = await loader();
        return QuestionsFileSchema.parse(mod.default);
      }),
    );
    const questions: Question[] = questionChunks.flat();

    // Optional Written/Practical rubric questions (written/*.json)
    const matchingWritten = Object.entries(writtenModules)
      .filter(([path]) => extractPackId(path) === packId)
      .sort(([a], [b]) => a.localeCompare(b));
    const writtenChunks = await Promise.all(
      matchingWritten.map(async ([, loader]) => {
        const mod = await loader();
        return WrittenQuestionsFileSchema.parse(mod.default);
      }),
    );
    const writtenQuestions: WrittenQuestion[] = writtenChunks.flat();

    const passagesById: Record<string, PassageGroup> = {};
    for (const p of passages) passagesById[p.id] = p;

    const questionsById: Record<string, Question> = {};
    for (const q of questions) questionsById[q.id] = q;

    const writtenQuestionsById: Record<string, WrittenQuestion> = {};
    for (const w of writtenQuestions) writtenQuestionsById[w.id] = w;

    return {
      manifest,
      blueprint,
      taxonomy,
      keywordDictionary,
      passages,
      passagesById,
      lessons,
      questions,
      questionsById,
      writtenQuestions,
      writtenQuestionsById,
      flashcards,
    };
  })();

  packCache.set(packId, promise);
  return promise;
}
