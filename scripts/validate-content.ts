import fs from 'node:fs';
import path from 'node:path';
import { parseLessonMarkdown } from '../src/packs/markdown';
import { checkProfileBankFeasibility } from '../src/packs/profileMetrics';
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
  type LawFlashcard,
  type PackManifest,
  type ParsedLesson,
  type PassageGroup,
  type Question,
  type TaxonomyFile,
  type WrittenQuestion,
} from '../src/packs/schema';
import { getAllTaxonomyTagIds, matchesTagPattern } from '../src/packs/taxonomy';

const PACKS_DIR = path.resolve(process.cwd(), 'content/packs');
const ADDONS_DIR = path.resolve(process.cwd(), 'content/addons');
const PROFILES_DIR = path.resolve(process.cwd(), 'content/profiles');

interface ValidationError {
  scope: string;
  file: string;
  message: string;
}

interface ValidatedPackState {
  manifest: PackManifest;
  taxonomy?: TaxonomyFile;
  questions: Question[];
  writtenQuestions: WrittenQuestion[];
  questionIds: Set<string>;
}

interface ValidatedAddonState {
  manifest: AddonManifest;
  questions: Question[];
  writtenQuestions: WrittenQuestion[];
}

function readJson(filePath: string): unknown {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function validatePackDir(packDir: string): {
  errors: ValidationError[];
  summary: string;
  state?: ValidatedPackState;
} {
  const folder = path.basename(packDir);
  const errors: ValidationError[] = [];

  const manifestPath = path.join(packDir, 'manifest.json');
  const blueprintPath = path.join(packDir, 'blueprint.json');

  if (!fs.existsSync(manifestPath)) {
    return {
      errors: [{ scope: folder, file: 'manifest.json', message: 'Missing manifest.json' }],
      summary: `${folder}: missing manifest.json`,
    };
  }
  if (!fs.existsSync(blueprintPath)) {
    return {
      errors: [{ scope: folder, file: 'blueprint.json', message: 'Missing blueprint.json' }],
      summary: `${folder}: missing blueprint.json`,
    };
  }

  const manifestParsed = PackManifestSchema.safeParse(readJson(manifestPath));
  if (!manifestParsed.success) {
    for (const issue of manifestParsed.error.issues) {
      errors.push({
        scope: folder,
        file: 'manifest.json',
        message: `${issue.path.join('.')}: ${issue.message}`,
      });
    }
    return { errors, summary: `${folder}: invalid manifest.json` };
  }
  const manifest = manifestParsed.data;

  if (manifest.id !== folder) {
    errors.push({
      scope: manifest.id,
      file: 'manifest.json',
      message: `Folder name "${folder}" must match manifest.id "${manifest.id}"`,
    });
  }

  const blueprintParsed = ExamBlueprintSchema.safeParse(readJson(blueprintPath));
  if (!blueprintParsed.success) {
    for (const issue of blueprintParsed.error.issues) {
      errors.push({
        scope: manifest.id,
        file: 'blueprint.json',
        message: `${issue.path.join('.')}: ${issue.message}`,
      });
    }
    return { errors, summary: `${manifest.id}: invalid blueprint.json` };
  }
  const blueprint = blueprintParsed.data;

  if (blueprint.packId !== manifest.id) {
    errors.push({
      scope: manifest.id,
      file: 'blueprint.json',
      message: `blueprint.packId "${blueprint.packId}" must match manifest.id "${manifest.id}"`,
    });
  }

  // Optional taxonomy.json
  let taxonomy: TaxonomyFile | undefined;
  let validTaxonomyTags: Set<string> | null = null;
  const taxonomyPath = path.join(packDir, 'taxonomy.json');
  if (fs.existsSync(taxonomyPath)) {
    const taxParsed = TaxonomyFileSchema.safeParse(readJson(taxonomyPath));
    if (!taxParsed.success) {
      for (const issue of taxParsed.error.issues) {
        errors.push({
          scope: manifest.id,
          file: 'taxonomy.json',
          message: `${issue.path.join('.')}: ${issue.message}`,
        });
      }
    } else {
      taxonomy = taxParsed.data;
      if (taxonomy.packId !== manifest.id) {
        errors.push({
          scope: manifest.id,
          file: 'taxonomy.json',
          message: `taxonomy.packId "${taxonomy.packId}" must match manifest.id "${manifest.id}"`,
        });
      }
      validTaxonomyTags = getAllTaxonomyTagIds(taxonomy);
    }
  }

  // Optional keyword-dictionary.json
  const dictPath = path.join(packDir, 'keyword-dictionary.json');
  if (fs.existsSync(dictPath)) {
    const dictParsed = KeywordDictionarySchema.safeParse(readJson(dictPath));
    if (!dictParsed.success) {
      for (const issue of dictParsed.error.issues) {
        errors.push({
          scope: manifest.id,
          file: 'keyword-dictionary.json',
          message: `${issue.path.join('.')}: ${issue.message}`,
        });
      }
    } else if (validTaxonomyTags) {
      for (const rule of dictParsed.data.rules) {
        const anyMatch = Array.from(validTaxonomyTags).some((t) =>
          matchesTagPattern(t, rule.tagPattern),
        );
        if (!anyMatch) {
          errors.push({
            scope: manifest.id,
            file: 'keyword-dictionary.json',
            message: `Rule "${rule.labelTh}" tagPattern "${rule.tagPattern}" matches no tag in taxonomy.json`,
          });
        }
      }
    }
  }

  const subjectTopics = new Map<string, Set<string>>();
  for (const subject of manifest.subjects) {
    subjectTopics.set(subject.id, new Set(subject.topics.map((t) => t.id)));
  }

  // Validate blueprint levels cover every subject
  for (const level of blueprint.levels) {
    for (const subject of manifest.subjects) {
      if (level.subjectPassThresholds[subject.id] === undefined) {
        errors.push({
          scope: manifest.id,
          file: 'blueprint.json',
          message: `Level "${level.id}" missing pass threshold for subject "${subject.id}"`,
        });
      }
    }
  }

  // Validate optional passages.json and optional passages/*.json
  const passageIds = new Set<string>();
  const passages: PassageGroup[] = [];
  const passageSources: { label: string; fullPath: string }[] = [];

  const passagesPath = path.join(packDir, 'passages.json');
  if (fs.existsSync(passagesPath)) {
    passageSources.push({ label: 'passages.json', fullPath: passagesPath });
  }

  const passagesDir = path.join(packDir, 'passages');
  if (fs.existsSync(passagesDir)) {
    const pFiles = fs
      .readdirSync(passagesDir)
      .filter((f) => f.endsWith('.json'))
      .sort();
    for (const file of pFiles) {
      passageSources.push({ label: `passages/${file}`, fullPath: path.join(passagesDir, file) });
    }
  }

  for (const src of passageSources) {
    const parsed = PassageGroupsFileSchema.safeParse(readJson(src.fullPath));
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push({
          scope: manifest.id,
          file: src.label,
          message: `${issue.path.join('.')}: ${issue.message}`,
        });
      }
      continue;
    }

    for (const p of parsed.data) {
      if (passageIds.has(p.id)) {
        errors.push({
          scope: manifest.id,
          file: src.label,
          message: `Duplicate passage group ID "${p.id}"`,
        });
      }
      passageIds.add(p.id);
      passages.push(p);

      if (p.packId !== manifest.id) {
        errors.push({
          scope: manifest.id,
          file: src.label,
          message: `Passage "${p.id}" packId "${p.packId}" does not match "${manifest.id}"`,
        });
      }
      if (!subjectTopics.get(p.subject)?.has(p.topic)) {
        errors.push({
          scope: manifest.id,
          file: src.label,
          message: `Passage "${p.id}" references invalid subject/topic "${p.subject}/${p.topic}"`,
        });
      }
    }
  }

  // Validate optional flashcards.json
  const flashcardIds = new Set<string>();
  let flashcards: LawFlashcard[] = [];
  const flashcardsPath = path.join(packDir, 'flashcards.json');
  if (fs.existsSync(flashcardsPath)) {
    const parsed = FlashcardsFileSchema.safeParse(readJson(flashcardsPath));
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push({
          scope: manifest.id,
          file: 'flashcards.json',
          message: `${issue.path.join('.')}: ${issue.message}`,
        });
      }
    } else {
      flashcards = parsed.data;
      for (const fc of flashcards) {
        if (flashcardIds.has(fc.id)) {
          errors.push({
            scope: manifest.id,
            file: 'flashcards.json',
            message: `Duplicate flashcard ID "${fc.id}"`,
          });
        }
        flashcardIds.add(fc.id);
      }
    }
  }

  // Validate Markdown lessons
  const lessonIds = new Set<string>();
  const lessons: ParsedLesson[] = [];
  const lessonsDir = path.join(packDir, 'lessons');
  if (fs.existsSync(lessonsDir)) {
    const mdFiles = fs
      .readdirSync(lessonsDir)
      .filter((f) => f.endsWith('.md'))
      .sort();

    for (const file of mdFiles) {
      try {
        const raw = fs.readFileSync(path.join(lessonsDir, file), 'utf-8');
        const lesson = parseLessonMarkdown(raw, `lessons/${file}`);
        if (lessonIds.has(lesson.id)) {
          errors.push({
            scope: manifest.id,
            file: `lessons/${file}`,
            message: `Duplicate lesson ID "${lesson.id}"`,
          });
        }
        lessonIds.add(lesson.id);
        lessons.push(lesson);

        if (lesson.packId !== manifest.id) {
          errors.push({
            scope: manifest.id,
            file: `lessons/${file}`,
            message: `Lesson packId "${lesson.packId}" does not match "${manifest.id}"`,
          });
        }
        if (!subjectTopics.get(lesson.subject)?.has(lesson.topic)) {
          errors.push({
            scope: manifest.id,
            file: `lessons/${file}`,
            message: `Lesson "${lesson.id}" references invalid subject/topic "${lesson.subject}/${lesson.topic}"`,
          });
        }
      } catch (err) {
        errors.push({
          scope: manifest.id,
          file: `lessons/${file}`,
          message: err instanceof Error ? err.message : String(err),
        });
      }
    }
  }

  // Validate questions/*.json
  const questionIds = new Set<string>();
  const questions: Question[] = [];
  const countBySubject = new Map<string, number>();
  const countByTopic = new Map<string, number>();
  const questionsDir = path.join(packDir, 'questions');

  if (!fs.existsSync(questionsDir)) {
    errors.push({ scope: manifest.id, file: 'questions/', message: 'Missing questions directory' });
  } else {
    const qFiles = fs
      .readdirSync(questionsDir)
      .filter((f) => f.endsWith('.json'))
      .sort();

    for (const file of qFiles) {
      const parsed = QuestionsFileSchema.safeParse(readJson(path.join(questionsDir, file)));
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          errors.push({
            scope: manifest.id,
            file: `questions/${file}`,
            message: `${issue.path.join('.')}: ${issue.message}`,
          });
        }
        continue;
      }

      for (const q of parsed.data) {
        if (questionIds.has(q.id)) {
          errors.push({
            scope: manifest.id,
            file: `questions/${file}`,
            message: `Duplicate question ID "${q.id}"`,
          });
        }
        questionIds.add(q.id);
        questions.push(q);

        countBySubject.set(q.subject, (countBySubject.get(q.subject) ?? 0) + 1);
        const topicKey = `${q.subject}::${q.topic}`;
        countByTopic.set(topicKey, (countByTopic.get(topicKey) ?? 0) + 1);

        if (q.packId !== manifest.id) {
          errors.push({
            scope: manifest.id,
            file: `questions/${file}`,
            message: `Question "${q.id}" packId "${q.packId}" does not match "${manifest.id}"`,
          });
        }
        if (!subjectTopics.get(q.subject)?.has(q.topic)) {
          errors.push({
            scope: manifest.id,
            file: `questions/${file}`,
            message: `Question "${q.id}" references invalid subject/topic "${q.subject}/${q.topic}"`,
          });
        }
        if (validTaxonomyTags) {
          if (!q.taxonomyTag) {
            errors.push({
              scope: manifest.id,
              file: `questions/${file}`,
              message: `Question "${q.id}" must declare taxonomyTag (pack has taxonomy.json)`,
            });
          } else if (!validTaxonomyTags.has(q.taxonomyTag)) {
            errors.push({
              scope: manifest.id,
              file: `questions/${file}`,
              message: `Question "${q.id}" taxonomyTag "${q.taxonomyTag}" not found in taxonomy.json`,
            });
          }
        }
        if (q.passageGroupId && !passageIds.has(q.passageGroupId)) {
          errors.push({
            scope: manifest.id,
            file: `questions/${file}`,
            message: `Question "${q.id}" references unknown passageGroupId "${q.passageGroupId}"`,
          });
        }
      }
    }
  }

  // Validate optional written/*.json (written-rubric items)
  const writtenQuestions: WrittenQuestion[] = [];
  const writtenDir = path.join(packDir, 'written');
  if (fs.existsSync(writtenDir)) {
    const wFiles = fs
      .readdirSync(writtenDir)
      .filter((f) => f.endsWith('.json'))
      .sort();

    for (const file of wFiles) {
      const parsed = WrittenQuestionsFileSchema.safeParse(readJson(path.join(writtenDir, file)));
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          errors.push({
            scope: manifest.id,
            file: `written/${file}`,
            message: `${issue.path.join('.')}: ${issue.message}`,
          });
        }
        continue;
      }

      for (const w of parsed.data) {
        if (questionIds.has(w.id)) {
          errors.push({
            scope: manifest.id,
            file: `written/${file}`,
            message: `Duplicate written question ID "${w.id}"`,
          });
        }
        questionIds.add(w.id);
        writtenQuestions.push(w);

        if (w.packId !== manifest.id) {
          errors.push({
            scope: manifest.id,
            file: `written/${file}`,
            message: `Written question "${w.id}" packId "${w.packId}" does not match "${manifest.id}"`,
          });
        }
        if (validTaxonomyTags && !validTaxonomyTags.has(w.taxonomyTag)) {
          errors.push({
            scope: manifest.id,
            file: `written/${file}`,
            message: `Written question "${w.id}" taxonomyTag "${w.taxonomyTag}" not found in taxonomy.json`,
          });
        }
      }
    }
  }

  // Verify every blueprint exam quota (both subject-level AND topicDistribution!)
  for (const exam of blueprint.exams) {
    for (const subj of exam.subjects) {
      const availableSubj = countBySubject.get(subj.subjectId) ?? 0;
      if (availableSubj < subj.totalItems) {
        errors.push({
          scope: manifest.id,
          file: 'blueprint.json',
          message: `Exam "${exam.id}" requires ${subj.totalItems} items for subject "${subj.subjectId}", but only ${availableSubj} exist`,
        });
      }

      if (subj.topicDistribution) {
        for (const td of subj.topicDistribution) {
          const availableTopic = countByTopic.get(`${subj.subjectId}::${td.topicId}`) ?? 0;
          if (availableTopic < td.items) {
            errors.push({
              scope: manifest.id,
              file: 'blueprint.json',
              message: `Exam "${exam.id}" requires ${td.items} items for topic "${subj.subjectId}/${td.topicId}", but only ${availableTopic} exist`,
            });
          }
        }
      }
    }
  }

  const needsReviewCount = questions.filter((q) => q.reviewStatus === 'needs-review').length;
  const writtenSummary = writtenQuestions.length > 0 ? `, ${writtenQuestions.length} written/rubric` : '';
  const summary = `Pack "${manifest.id}" (${manifest.shortName} | ${manifest.type}): ${lessons.length} lessons, ${passages.length} passage groups, ${questions.length} MC questions (${needsReviewCount} needs-review)${writtenSummary}, ${flashcards.length} flashcards`;
  return {
    errors,
    summary,
    state: {
      manifest,
      taxonomy,
      questions,
      writtenQuestions,
      questionIds,
    },
  };
}

function validateAddonDir(
  addonDir: string,
  packsById: Map<string, ValidatedPackState>,
): { errors: ValidationError[]; summary: string; state?: ValidatedAddonState } {
  const folder = path.basename(addonDir);
  const errors: ValidationError[] = [];
  const manifestPath = path.join(addonDir, 'manifest.json');

  if (!fs.existsSync(manifestPath)) {
    return {
      errors: [{ scope: `addon:${folder}`, file: 'manifest.json', message: 'Missing manifest.json' }],
      summary: `Addon "${folder}": missing manifest.json`,
    };
  }

  const manifestParsed = AddonManifestSchema.safeParse(readJson(manifestPath));
  if (!manifestParsed.success) {
    for (const issue of manifestParsed.error.issues) {
      errors.push({
        scope: `addon:${folder}`,
        file: 'manifest.json',
        message: `${issue.path.join('.')}: ${issue.message}`,
      });
    }
    return { errors, summary: `Addon "${folder}": invalid manifest.json` };
  }
  const manifest = manifestParsed.data;

  if (manifest.id !== folder) {
    errors.push({
      scope: `addon:${manifest.id}`,
      file: 'manifest.json',
      message: `Folder name "${folder}" must match addon manifest.id "${manifest.id}"`,
    });
  }

  const targetPack = packsById.get(manifest.targetPackId);
  if (!targetPack) {
    errors.push({
      scope: `addon:${manifest.id}`,
      file: 'manifest.json',
      message: `targetPackId "${manifest.targetPackId}" does not exist in content/packs/`,
    });
  }

  const validTags = targetPack?.taxonomy
    ? getAllTaxonomyTagIds(targetPack.taxonomy, manifest.extraTaxonomyTags)
    : null;

  const seenIds = new Set<string>();
  const questions: Question[] = [];
  const qDir = path.join(addonDir, 'questions');
  if (fs.existsSync(qDir)) {
    for (const file of fs.readdirSync(qDir).filter((f) => f.endsWith('.json')).sort()) {
      const parsed = QuestionsFileSchema.safeParse(readJson(path.join(qDir, file)));
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          errors.push({
            scope: `addon:${manifest.id}`,
            file: `questions/${file}`,
            message: `${issue.path.join('.')}: ${issue.message}`,
          });
        }
        continue;
      }
      for (const q of parsed.data) {
        if (seenIds.has(q.id) || targetPack?.questionIds.has(q.id)) {
          errors.push({
            scope: `addon:${manifest.id}`,
            file: `questions/${file}`,
            message: `Duplicate question ID "${q.id}" (conflicts with core pack or addon)`,
          });
        }
        seenIds.add(q.id);
        questions.push(q);

        if (q.packId !== manifest.targetPackId) {
          errors.push({
            scope: `addon:${manifest.id}`,
            file: `questions/${file}`,
            message: `Question "${q.id}" packId "${q.packId}" must match targetPackId "${manifest.targetPackId}"`,
          });
        }
        if (validTags) {
          if (!q.taxonomyTag) {
            errors.push({
              scope: `addon:${manifest.id}`,
              file: `questions/${file}`,
              message: `Addon question "${q.id}" must specify taxonomyTag`,
            });
          } else if (!validTags.has(q.taxonomyTag)) {
            errors.push({
              scope: `addon:${manifest.id}`,
              file: `questions/${file}`,
              message: `Addon question "${q.id}" taxonomyTag "${q.taxonomyTag}" not found in core taxonomy or addon extraTaxonomyTags`,
            });
          }
        }
      }
    }
  }

  const writtenQuestions: WrittenQuestion[] = [];
  const wDir = path.join(addonDir, 'written');
  if (fs.existsSync(wDir)) {
    for (const file of fs.readdirSync(wDir).filter((f) => f.endsWith('.json')).sort()) {
      const parsed = WrittenQuestionsFileSchema.safeParse(readJson(path.join(wDir, file)));
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          errors.push({
            scope: `addon:${manifest.id}`,
            file: `written/${file}`,
            message: `${issue.path.join('.')}: ${issue.message}`,
          });
        }
        continue;
      }
      writtenQuestions.push(...parsed.data);
    }
  }

  // Validate optional addon lessons
  const lessonsDir = path.join(addonDir, 'lessons');
  let lessonCount = 0;
  if (fs.existsSync(lessonsDir)) {
    for (const file of fs.readdirSync(lessonsDir).filter((f) => f.endsWith('.md')).sort()) {
      try {
        parseLessonMarkdown(fs.readFileSync(path.join(lessonsDir, file), 'utf-8'), `lessons/${file}`);
        lessonCount += 1;
      } catch (err) {
        errors.push({
          scope: `addon:${manifest.id}`,
          file: `lessons/${file}`,
          message: err instanceof Error ? err.message : String(err),
        });
      }
    }
  }

  const summary = `Addon "${manifest.id}" -> "${manifest.targetPackId}": ${questions.length} MC questions, ${lessonCount} lessons, ${manifest.extraTaxonomyTags.length} extra tags`;
  return {
    errors,
    summary,
    state: { manifest, questions, writtenQuestions },
  };
}

function validateProfiles(
  packsById: Map<string, ValidatedPackState>,
  addonsById: Map<string, ValidatedAddonState>,
): { errors: ValidationError[]; summaries: string[] } {
  const errors: ValidationError[] = [];
  const summaries: string[] = [];
  if (!fs.existsSync(PROFILES_DIR)) return { errors, summaries };

  const seenProfileIds = new Set<string>();
  const groupDirs = fs
    .readdirSync(PROFILES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const group of groupDirs) {
    const groupPath = path.join(PROFILES_DIR, group.name);
    const jsonFiles = fs
      .readdirSync(groupPath)
      .filter((f) => f.endsWith('.json'))
      .sort();

    for (const file of jsonFiles) {
      const rel = `${group.name}/${file}`;
      const parsed = AgencyProfileSchema.safeParse(readJson(path.join(groupPath, file)));
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          errors.push({
            scope: `profile:${rel}`,
            file: rel,
            message: `${issue.path.join('.')}: ${issue.message}`,
          });
        }
        continue;
      }

      const profile: AgencyProfile = parsed.data;
      const expectedId = path.basename(file, '.json');
      if (profile.id !== expectedId) {
        errors.push({
          scope: `profile:${profile.id}`,
          file: rel,
          message: `Filename "${expectedId}.json" must match profile.id "${profile.id}"`,
        });
      }
      if (seenProfileIds.has(profile.id)) {
        errors.push({
          scope: `profile:${profile.id}`,
          file: rel,
          message: `Duplicate profile ID "${profile.id}"`,
        });
      }
      seenProfileIds.add(profile.id);

      const corePack = packsById.get(profile.packId);
      if (!corePack) {
        errors.push({
          scope: `profile:${profile.id}`,
          file: rel,
          message: `packId "${profile.packId}" does not exist in content/packs/`,
        });
        continue;
      }

      if (profile.includesPhaseA && !packsById.has(profile.phaseAPackId)) {
        errors.push({
          scope: `profile:${profile.id}`,
          file: rel,
          message: `phaseAPackId "${profile.phaseAPackId}" does not exist in content/packs/`,
        });
      }

      // Merge core + profile addons
      const mergedQuestions: Question[] = [...corePack.questions];
      const extraTags = [];
      for (const addonId of profile.addons) {
        const addon = addonsById.get(addonId);
        if (!addon) {
          errors.push({
            scope: `profile:${profile.id}`,
            file: rel,
            message: `Unknown addon "${addonId}" referenced in profile.addons[]`,
          });
          continue;
        }
        mergedQuestions.push(...addon.questions);
        extraTags.push(...addon.manifest.extraTaxonomyTags);
      }

      // Check every tagPattern matches at least one known taxonomy tag
      if (corePack.taxonomy) {
        const allTags = Array.from(getAllTaxonomyTagIds(corePack.taxonomy, extraTags));
        for (const sec of profile.sections) {
          if (!allTags.some((t) => matchesTagPattern(t, sec.tagPattern))) {
            errors.push({
              scope: `profile:${profile.id}`,
              file: rel,
              message: `Section "${sec.labelTh}" tagPattern "${sec.tagPattern}" matches no tag in taxonomy or profile addons`,
            });
          }
        }
      }

      // Verify bank has enough non-overlapping items for every section of this profile!
      const feasibility = checkProfileBankFeasibility(mergedQuestions, profile);
      if (!feasibility.feasible) {
        for (const sec of feasibility.sections) {
          if (sec.shortfall > 0) {
            errors.push({
              scope: `profile:${profile.id}`,
              file: rel,
              message: `Section "${sec.labelTh}" (${sec.tagPattern}) requires ${sec.required} items, but only ${sec.allocatedWithoutOverlap} non-overlapping items available (total matching: ${sec.availableTotal})`,
            });
          }
        }
      }

      const totalScore = profile.sections.reduce((s, x) => s + x.items * x.scorePerItem, 0);
      summaries.push(
        `Profile "${profile.id}" (${profile.shortNameTh} | ${profile.agencyType}): ${feasibility.totalRequired} items / ${totalScore} pts / ${profile.timeLimitMin} min${profile.includesPhaseA ? ' (+ ภาค ก.)' : ''}, addons=[${profile.addons.join(', ')}]`,
      );
    }
  }

  return { errors, summaries };
}

function main() {
  if (!fs.existsSync(PACKS_DIR)) {
    console.error(`Packs directory not found: ${PACKS_DIR}`);
    process.exit(1);
  }

  const packDirs = fs
    .readdirSync(PACKS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => path.join(PACKS_DIR, d.name))
    .filter((dir) => fs.existsSync(path.join(dir, 'manifest.json')));

  if (packDirs.length === 0) {
    console.error('No exam packs found under content/packs/');
    process.exit(1);
  }

  let totalErrors = 0;
  const packsById = new Map<string, ValidatedPackState>();
  const addonsById = new Map<string, ValidatedAddonState>();

  for (const dir of packDirs) {
    const { errors, summary, state } = validatePackDir(dir);
    if (state) packsById.set(state.manifest.id, state);
    if (errors.length === 0) {
      console.log(`✓ ${summary}`);
    } else {
      console.error(`✗ ${summary}`);
      for (const err of errors) {
        console.error(`  [${err.scope}] ${err.file}: ${err.message}`);
      }
      totalErrors += errors.length;
    }
  }

  if (fs.existsSync(ADDONS_DIR)) {
    const addonDirs = fs
      .readdirSync(ADDONS_DIR, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => path.join(ADDONS_DIR, d.name))
      .filter((dir) => fs.existsSync(path.join(dir, 'manifest.json')));

    for (const dir of addonDirs) {
      const { errors, summary, state } = validateAddonDir(dir, packsById);
      if (state) addonsById.set(state.manifest.id, state);
      if (errors.length === 0) {
        console.log(`✓ ${summary}`);
      } else {
        console.error(`✗ ${summary}`);
        for (const err of errors) {
          console.error(`  [${err.scope}] ${err.file}: ${err.message}`);
        }
        totalErrors += errors.length;
      }
    }
  }

  const profileResult = validateProfiles(packsById, addonsById);
  for (const s of profileResult.summaries) {
    console.log(`✓ ${s}`);
  }
  for (const err of profileResult.errors) {
    console.error(`✗ [${err.scope}] ${err.file}: ${err.message}`);
    totalErrors += 1;
  }

  if (totalErrors > 0) {
    console.error(`\nContent validation failed with ${totalErrors} error(s).`);
    process.exit(1);
  }

  console.log('\nAll exam packs, add-on modules, and agency profiles passed content validation.');
}

main();
