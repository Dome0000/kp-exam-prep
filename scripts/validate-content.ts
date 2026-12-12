import fs from 'node:fs';
import path from 'node:path';
import { parseLessonMarkdown } from '../src/packs/markdown';
import {
  ExamBlueprintSchema,
  FlashcardsFileSchema,
  PackManifestSchema,
  PassageGroupsFileSchema,
  QuestionsFileSchema,
  type LawFlashcard,
  type ParsedLesson,
  type PassageGroup,
  type Question,
} from '../src/packs/schema';

const PACKS_DIR = path.resolve(process.cwd(), 'content/packs');

interface ValidationError {
  packId: string;
  file: string;
  message: string;
}

function readJson(filePath: string): unknown {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function validatePackDir(packDir: string): { errors: ValidationError[]; summary: string } {
  const folder = path.basename(packDir);
  const errors: ValidationError[] = [];

  const manifestPath = path.join(packDir, 'manifest.json');
  const blueprintPath = path.join(packDir, 'blueprint.json');

  if (!fs.existsSync(manifestPath)) {
    return {
      errors: [{ packId: folder, file: 'manifest.json', message: 'Missing manifest.json' }],
      summary: `${folder}: missing manifest.json`,
    };
  }
  if (!fs.existsSync(blueprintPath)) {
    return {
      errors: [{ packId: folder, file: 'blueprint.json', message: 'Missing blueprint.json' }],
      summary: `${folder}: missing blueprint.json`,
    };
  }

  const manifestParsed = PackManifestSchema.safeParse(readJson(manifestPath));
  if (!manifestParsed.success) {
    for (const issue of manifestParsed.error.issues) {
      errors.push({
        packId: folder,
        file: 'manifest.json',
        message: `${issue.path.join('.')}: ${issue.message}`,
      });
    }
    return { errors, summary: `${folder}: invalid manifest.json` };
  }
  const manifest = manifestParsed.data;

  if (manifest.id !== folder) {
    errors.push({
      packId: manifest.id,
      file: 'manifest.json',
      message: `Folder name "${folder}" must match manifest.id "${manifest.id}"`,
    });
  }

  const blueprintParsed = ExamBlueprintSchema.safeParse(readJson(blueprintPath));
  if (!blueprintParsed.success) {
    for (const issue of blueprintParsed.error.issues) {
      errors.push({
        packId: manifest.id,
        file: 'blueprint.json',
        message: `${issue.path.join('.')}: ${issue.message}`,
      });
    }
    return { errors, summary: `${manifest.id}: invalid blueprint.json` };
  }
  const blueprint = blueprintParsed.data;

  if (blueprint.packId !== manifest.id) {
    errors.push({
      packId: manifest.id,
      file: 'blueprint.json',
      message: `blueprint.packId "${blueprint.packId}" must match manifest.id "${manifest.id}"`,
    });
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
          packId: manifest.id,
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
          packId: manifest.id,
          file: src.label,
          message: `${issue.path.join('.')}: ${issue.message}`,
        });
      }
      continue;
    }

    for (const p of parsed.data) {
      if (passageIds.has(p.id)) {
        errors.push({
          packId: manifest.id,
          file: src.label,
          message: `Duplicate passage group ID "${p.id}"`,
        });
      }
      passageIds.add(p.id);
      passages.push(p);

      if (p.packId !== manifest.id) {
        errors.push({
          packId: manifest.id,
          file: src.label,
          message: `Passage "${p.id}" packId "${p.packId}" does not match "${manifest.id}"`,
        });
      }
      if (!subjectTopics.get(p.subject)?.has(p.topic)) {
        errors.push({
          packId: manifest.id,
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
          packId: manifest.id,
          file: 'flashcards.json',
          message: `${issue.path.join('.')}: ${issue.message}`,
        });
      }
    } else {
      flashcards = parsed.data;
      for (const fc of flashcards) {
        if (flashcardIds.has(fc.id)) {
          errors.push({
            packId: manifest.id,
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
            packId: manifest.id,
            file: `lessons/${file}`,
            message: `Duplicate lesson ID "${lesson.id}"`,
          });
        }
        lessonIds.add(lesson.id);
        lessons.push(lesson);

        if (lesson.packId !== manifest.id) {
          errors.push({
            packId: manifest.id,
            file: `lessons/${file}`,
            message: `Lesson packId "${lesson.packId}" does not match "${manifest.id}"`,
          });
        }
        if (!subjectTopics.get(lesson.subject)?.has(lesson.topic)) {
          errors.push({
            packId: manifest.id,
            file: `lessons/${file}`,
            message: `Lesson "${lesson.id}" references invalid subject/topic "${lesson.subject}/${lesson.topic}"`,
          });
        }
      } catch (err) {
        errors.push({
          packId: manifest.id,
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
    errors.push({ packId: manifest.id, file: 'questions/', message: 'Missing questions directory' });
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
            packId: manifest.id,
            file: `questions/${file}`,
            message: `${issue.path.join('.')}: ${issue.message}`,
          });
        }
        continue;
      }

      for (const q of parsed.data) {
        if (questionIds.has(q.id)) {
          errors.push({
            packId: manifest.id,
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
            packId: manifest.id,
            file: `questions/${file}`,
            message: `Question "${q.id}" packId "${q.packId}" does not match "${manifest.id}"`,
          });
        }
        if (!subjectTopics.get(q.subject)?.has(q.topic)) {
          errors.push({
            packId: manifest.id,
            file: `questions/${file}`,
            message: `Question "${q.id}" references invalid subject/topic "${q.subject}/${q.topic}"`,
          });
        }
        if (q.passageGroupId && !passageIds.has(q.passageGroupId)) {
          errors.push({
            packId: manifest.id,
            file: `questions/${file}`,
            message: `Question "${q.id}" references unknown passageGroupId "${q.passageGroupId}"`,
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
          packId: manifest.id,
          file: 'blueprint.json',
          message: `Exam "${exam.id}" requires ${subj.totalItems} items for subject "${subj.subjectId}", but only ${availableSubj} exist`,
        });
      }

      if (subj.topicDistribution) {
        for (const td of subj.topicDistribution) {
          const availableTopic = countByTopic.get(`${subj.subjectId}::${td.topicId}`) ?? 0;
          if (availableTopic < td.items) {
            errors.push({
              packId: manifest.id,
              file: 'blueprint.json',
              message: `Exam "${exam.id}" requires ${td.items} items for topic "${subj.subjectId}/${td.topicId}", but only ${availableTopic} exist`,
            });
          }
        }
      }
    }
  }

  const needsReviewCount = questions.filter((q) => q.reviewStatus === 'needs-review').length;
  const summary = `Pack "${manifest.id}" (${manifest.shortName} | ${manifest.type}): ${lessons.length} Markdown lessons, ${passages.length} passage groups, ${questions.length} questions (${needsReviewCount} needs-review), ${flashcards.length} law flashcards`;
  return { errors, summary };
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
  for (const dir of packDirs) {
    const { errors, summary } = validatePackDir(dir);
    if (errors.length === 0) {
      console.log(`✓ ${summary}`);
    } else {
      console.error(`✗ ${summary}`);
      for (const err of errors) {
        console.error(`  [${err.packId}] ${err.file}: ${err.message}`);
      }
      totalErrors += errors.length;
    }
  }

  if (totalErrors > 0) {
    console.error(`\nContent validation failed with ${totalErrors} error(s).`);
    process.exit(1);
  }

  console.log('\nAll exam packs passed content validation.');
}

main();
