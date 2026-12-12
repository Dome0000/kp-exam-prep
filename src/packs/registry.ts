import { parseLessonMarkdown } from './markdown';
import {
  ExamBlueprintSchema,
  FlashcardsFileSchema,
  PackManifestSchema,
  PassageGroupsFileSchema,
  QuestionsFileSchema,
  type LawFlashcard,
  type LoadedExamPack,
  type PackManifest,
  type ParsedLesson,
  type PassageGroup,
  type Question,
} from './schema';

/**
 * Exam Pack Plugin Registry.
 *
 * Dropping a new folder under `content/packs/<pack-id>/` with `manifest.json`,
 * `blueprint.json`, `lessons/*.md`, and `questions/*.json` automatically makes
 * it discoverable in the app with ZERO core code changes.
 */

const manifestModules = import.meta.glob<{ default: unknown }>(
  '../../content/packs/*/manifest.json',
  { eager: true },
);

const blueprintModules = import.meta.glob<{ default: unknown }>(
  '../../content/packs/*/blueprint.json',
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

function extractPackId(modulePath: string): string | null {
  const match = /\/content\/packs\/([^/]+)\//.exec(modulePath.replace(/\\/g, '/'));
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

const packCache = new Map<string, Promise<LoadedExamPack>>();

export function listAvailablePacks(): PackManifest[] {
  return packManifests;
}

export function getPackManifest(packId: string): PackManifest | undefined {
  return packManifests.find((p) => p.id === packId);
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

    // Question banks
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

    const passagesById: Record<string, PassageGroup> = {};
    for (const p of passages) passagesById[p.id] = p;

    const questionsById: Record<string, Question> = {};
    for (const q of questions) questionsById[q.id] = q;

    return {
      manifest,
      blueprint,
      passages,
      passagesById,
      lessons,
      questions,
      questionsById,
      flashcards,
    };
  })();

  packCache.set(packId, promise);
  return promise;
}
