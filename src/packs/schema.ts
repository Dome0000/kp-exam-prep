import { z } from 'zod';

export const ReviewStatusSchema = z.enum(['draft', 'needs-review', 'verified']);
export type ReviewStatus = z.infer<typeof ReviewStatusSchema>;

export const DifficultyLevelSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export type DifficultyLevel = z.infer<typeof DifficultyLevelSchema>;

export const QuestionTypeSchema = z.enum(['single-choice', 'multi-choice', 'passage-group']);
export type QuestionType = z.infer<typeof QuestionTypeSchema>;

export const ReferenceSchema = z.object({
  label: z.string().min(2),
  lawTitle: z.string().optional(),
  year: z.string().optional(),
  section: z.string().optional(),
  url: z.string().url().optional(),
});
export type ContentReference = z.infer<typeof ReferenceSchema>;

export const TopicDefinitionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  order: z.number().int().nonnegative(),
  supportsGenerator: z.enum(['number-series', 'percentage']).optional(),
});
export type TopicDefinition = z.infer<typeof TopicDefinitionSchema>;

export const SubjectDefinitionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  shortName: z.string().min(1),
  description: z.string().min(1),
  order: z.number().int().nonnegative(),
  isLawSubject: z.boolean().default(false),
  topics: z.array(TopicDefinitionSchema).min(1),
});
export type SubjectDefinition = z.infer<typeof SubjectDefinitionSchema>;

export const PackManifestSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, 'Pack ID must be lowercase kebab-case'),
  name: z.string().min(1),
  shortName: z.string().min(1),
  type: z.enum(['phase-a', 'phase-b']),
  version: z.string().min(1),
  description: z.string().min(1),
  positionCode: z.string().optional(),
  agency: z.string().optional(),
  subjects: z.array(SubjectDefinitionSchema).min(1),
});
export type PackManifest = z.infer<typeof PackManifestSchema>;

export const BlueprintLevelSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  shortName: z.string().min(1),
  description: z.string().min(1),
  available: z.boolean(),
  note: z.string().optional(),
  overallPassPercent: z.number().min(0).max(100).optional(),
  subjectPassThresholds: z.record(z.string(), z.number().min(0).max(100)),
});
export type BlueprintLevel = z.infer<typeof BlueprintLevelSchema>;

export const BlueprintTopicQuotaSchema = z.object({
  topicId: z.string().min(1),
  items: z.number().int().positive(),
});
export type BlueprintTopicQuota = z.infer<typeof BlueprintTopicQuotaSchema>;

export const BlueprintSubjectQuotaSchema = z.object({
  subjectId: z.string().min(1),
  totalItems: z.number().int().positive(),
  pointsPerItem: z.number().positive(),
  topicDistribution: z.array(BlueprintTopicQuotaSchema).optional(),
});
export type BlueprintSubjectQuota = z.infer<typeof BlueprintSubjectQuotaSchema>;

export const BlueprintExamSpecSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    shortName: z.string().min(1),
    description: z.string().min(1),
    category: z.enum(['official', 'mini', 'subject', 'placement']),
    timeLimitMinutes: z.number().int().positive(),
    requiresAllSubjectsPass: z.boolean(),
    subjects: z.array(BlueprintSubjectQuotaSchema).min(1),
  })
  .superRefine((exam, ctx) => {
    for (const subj of exam.subjects) {
      if (subj.topicDistribution && subj.topicDistribution.length > 0) {
        const sum = subj.topicDistribution.reduce((acc, t) => acc + t.items, 0);
        if (sum !== subj.totalItems) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Exam "${exam.id}" subject "${subj.subjectId}" topicDistribution sum (${sum}) must equal totalItems (${subj.totalItems})`,
            path: ['subjects'],
          });
        }
      }
    }
  });
export type BlueprintExamSpec = z.infer<typeof BlueprintExamSpecSchema>;

export const ExamBlueprintSchema = z
  .object({
    packId: z.string().min(1),
    defaultLevelId: z.string().min(1),
    levels: z.array(BlueprintLevelSchema).min(1),
    exams: z.array(BlueprintExamSpecSchema).min(1),
  })
  .superRefine((bp, ctx) => {
    if (!bp.levels.some((l) => l.id === bp.defaultLevelId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `defaultLevelId "${bp.defaultLevelId}" not found in levels`,
        path: ['defaultLevelId'],
      });
    }
  });
export type ExamBlueprint = z.infer<typeof ExamBlueprintSchema>;

export const TableDataSchema = z.object({
  caption: z.string().optional(),
  unit: z.string().optional(),
  headers: z.array(z.string().min(1)).min(2),
  rows: z.array(z.array(z.string())).min(1),
});
export type TableData = z.infer<typeof TableDataSchema>;

export const DialogueLineSchema = z.object({
  speaker: z.string().min(1),
  text: z.string().min(1),
});
export type DialogueLine = z.infer<typeof DialogueLineSchema>;

export const PassageGroupSchema = z
  .object({
    id: z.string().min(1),
    packId: z.string().min(1),
    subject: z.string().min(1),
    topic: z.string().min(1),
    kind: z.enum(['passage', 'dialogue', 'table', 'conditions']),
    title: z.string().min(1),
    instruction: z.string().optional(),
    bodyMarkdown: z.string().optional(),
    tableData: TableDataSchema.optional(),
    dialogue: z.array(DialogueLineSchema).optional(),
  })
  .superRefine((group, ctx) => {
    if (group.kind === 'table' && !group.tableData) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Table passage group "${group.id}" requires tableData`,
        path: ['tableData'],
      });
    }
    if (group.kind === 'dialogue' && (!group.dialogue || group.dialogue.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Dialogue passage group "${group.id}" requires dialogue`,
        path: ['dialogue'],
      });
    }
    if (
      (group.kind === 'passage' || group.kind === 'conditions') &&
      (!group.bodyMarkdown || group.bodyMarkdown.trim().length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${group.kind} passage group "${group.id}" requires bodyMarkdown`,
        path: ['bodyMarkdown'],
      });
    }
  });
export type PassageGroup = z.infer<typeof PassageGroupSchema>;

export const QuestionSchema = z
  .object({
    id: z.string().min(1),
    packId: z.string().min(1),
    subject: z.string().min(1),
    topic: z.string().min(1),
    subtopic: z.string().min(1),
    difficulty: DifficultyLevelSchema,
    type: QuestionTypeSchema,
    passageGroupId: z.string().optional(),
    passageOrder: z.number().int().positive().optional(),
    stem: z.string().min(5),
    choices: z.array(z.string().min(1)).length(4),
    answer: z.number().int().min(0).max(3),
    explanation: z.string().min(20, 'Explanation must teach the reasoning (min 20 chars)'),
    references: z.array(ReferenceSchema).default([]),
    tags: z.array(z.string()).default([]),
    source: z.literal('original'),
    reviewStatus: ReviewStatusSchema,
    version: z.number().int().positive().default(1),
  })
  .superRefine((q, ctx) => {
    if (q.answer < 0 || q.answer >= q.choices.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Question "${q.id}" answer index ${q.answer} is out of range`,
        path: ['answer'],
      });
    }
    if (q.type === 'passage-group' && !q.passageGroupId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Question "${q.id}" has type "passage-group" without passageGroupId`,
        path: ['passageGroupId'],
      });
    }
    const isLawTagged = q.subject === 'civics' || q.tags.includes('กฎหมาย');
    if (isLawTagged) {
      const hasLawRef = q.references.some((r) => Boolean(r.lawTitle && r.section));
      if (!hasLawRef) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Law question "${q.id}" must cite lawTitle and section in references[]`,
          path: ['references'],
        });
      }
    }
  });
export type Question = z.infer<typeof QuestionSchema>;

export const LessonFrontmatterSchema = z.object({
  id: z.string().min(1),
  packId: z.string().min(1),
  subject: z.string().min(1),
  topic: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().min(1),
  estimatedMinutes: z.number().int().positive(),
  order: z.number().int().nonnegative(),
  tags: z.array(z.string()).default([]),
  references: z.array(z.string()).default([]),
});
export type LessonFrontmatter = z.infer<typeof LessonFrontmatterSchema>;

export interface ParsedLesson extends LessonFrontmatter {
  bodyMarkdown: string;
}

export const FlashcardSchema = z.object({
  id: z.string().min(1),
  packId: z.string().min(1),
  subject: z.string().min(1),
  topic: z.string().min(1),
  lawTitle: z.string().min(3),
  section: z.string().min(1),
  front: z.string().min(5),
  back: z.string().min(5),
  tip: z.string().optional(),
  reviewStatus: ReviewStatusSchema,
});
export type LawFlashcard = z.infer<typeof FlashcardSchema>;

export const PassageGroupsFileSchema = z.array(PassageGroupSchema);
export const QuestionsFileSchema = z.array(QuestionSchema);
export const FlashcardsFileSchema = z.array(FlashcardSchema);

export interface LoadedExamPack {
  manifest: PackManifest;
  blueprint: ExamBlueprint;
  passages: PassageGroup[];
  passagesById: Record<string, PassageGroup>;
  lessons: ParsedLesson[];
  questions: Question[];
  questionsById: Record<string, Question>;
  flashcards: LawFlashcard[];
}
