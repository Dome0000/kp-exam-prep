import { z } from 'zod';

export const ReviewStatusSchema = z.enum(['draft', 'needs-review', 'verified']);
export type ReviewStatus = z.infer<typeof ReviewStatusSchema>;

export const DifficultyLevelSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export type DifficultyLevel = z.infer<typeof DifficultyLevelSchema>;

export const QuestionTypeSchema = z.enum(['single-choice', 'multi-choice', 'passage-group']);
export type QuestionType = z.infer<typeof QuestionTypeSchema>;

export const GeneratorTypeSchema = z.enum([
  'number-series',
  'percentage',
  'subnetting',
  'sql',
  'number-systems',
]);
export type GeneratorType = z.infer<typeof GeneratorTypeSchema>;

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
  supportsGenerator: GeneratorTypeSchema.optional(),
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
  usesProfiles: z.boolean().default(false),
  profileGroup: z.string().optional(),
  defaultProfileId: z.string().optional(),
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
    taxonomyTag: z.string().min(1).optional(),
    difficulty: DifficultyLevelSchema,
    type: QuestionTypeSchema,
    passageGroupId: z.string().optional(),
    passageOrder: z.number().int().positive().optional(),
    stem: z.string().min(5),
    figureSvg: z
      .string()
      .refine((svg) => {
        const trimmed = svg.trim();
        const lower = trimmed.toLowerCase();
        return (
          lower.startsWith('<svg') &&
          lower.endsWith('</svg>') &&
          !lower.includes('<script') &&
          !lower.includes('<foreignobject') &&
          !lower.includes('<iframe') &&
          !lower.includes('<object') &&
          !lower.includes('<embed') &&
          !lower.includes('javascript:') &&
          !/\son[a-z]+\s*=/.test(lower)
        );
      }, 'figureSvg must be a safe, self-contained <svg> element')
      .optional(),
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
    const isLawTagged =
      q.subject === 'civics' ||
      q.tags.includes('กฎหมาย') ||
      Boolean(q.taxonomyTag?.startsWith('law.'));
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

export const RubricCriterionSchema = z.object({
  id: z.string().min(1),
  criterionTh: z.string().min(5),
  points: z.number().positive(),
});
export type RubricCriterion = z.infer<typeof RubricCriterionSchema>;

export const WrittenQuestionSchema = z.object({
  id: z.string().min(1),
  packId: z.string().min(1),
  subject: z.string().min(1),
  topic: z.string().min(1),
  subtopic: z.string().min(1),
  taxonomyTag: z.string().min(1),
  difficulty: DifficultyLevelSchema,
  type: z.literal('written-rubric'),
  formatKind: z.enum(['essay', 'practical']),
  stem: z.string().min(10),
  modelAnswerMarkdown: z.string().min(30),
  rubricChecklist: z.array(RubricCriterionSchema).min(2),
  explanation: z.string().min(20),
  references: z.array(ReferenceSchema).default([]),
  tags: z.array(z.string()).default([]),
  source: z.literal('original'),
  reviewStatus: ReviewStatusSchema,
  version: z.number().int().positive().default(1),
});
export type WrittenQuestion = z.infer<typeof WrittenQuestionSchema>;

export const LessonFrontmatterSchema = z.object({
  id: z.string().min(1),
  packId: z.string().min(1),
  subject: z.string().min(1),
  topic: z.string().min(1),
  taxonomyTag: z.string().optional(),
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
  taxonomyTag: z.string().optional(),
  lawTitle: z.string().min(3),
  section: z.string().min(1),
  front: z.string().min(5),
  back: z.string().min(5),
  tip: z.string().optional(),
  reviewStatus: ReviewStatusSchema,
});
export type LawFlashcard = z.infer<typeof FlashcardSchema>;

// --- Taxonomy, Keyword Dictionary, Add-ons & Agency Profiles ---

export const TaxonomySubtopicSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/, 'Subtopic tag must be dotted lowercase'),
  nameTh: z.string().min(1),
  nameEn: z.string().min(1),
  evidenceBasis: z.enum(['verbatim-anchored', 'standard-depth-from-syllabus']),
  supportsGenerator: GeneratorTypeSchema.optional(),
});
export type TaxonomySubtopic = z.infer<typeof TaxonomySubtopicSchema>;

export const TaxonomyTopicSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+(\.[a-z0-9-]+)*$/, 'Topic tag must be dotted lowercase'),
  nameTh: z.string().min(1),
  nameEn: z.string().min(1),
  tier: z.enum(['core', 'common', 'specialized', 'agency-specific']),
  verbatimThaiAliases: z.array(z.string()).default([]),
  subtopics: z.array(TaxonomySubtopicSchema).min(1),
});
export type TaxonomyTopic = z.infer<typeof TaxonomyTopicSchema>;

export const TaxonomyFileSchema = z.object({
  schemaVersion: z.string().min(1),
  packId: z.string().min(1),
  positionTh: z.string().min(1),
  positionEn: z.string().min(1),
  topics: z.array(TaxonomyTopicSchema).min(1),
});
export type TaxonomyFile = z.infer<typeof TaxonomyFileSchema>;

export const KeywordRuleSchema = z.object({
  tagPattern: z.string().min(1),
  labelTh: z.string().min(1),
  exactPhrases: z.array(z.string().min(1)).default([]),
  acronyms: z.array(z.string().min(1)).default([]),
  keywords: z.array(z.string().min(1)).default([]),
  recommendedAddonId: z.string().optional(),
});
export type KeywordRule = z.infer<typeof KeywordRuleSchema>;

export const KeywordDictionarySchema = z.object({
  packId: z.string().min(1),
  version: z.string().min(1),
  rules: z.array(KeywordRuleSchema).min(1),
});
export type KeywordDictionary = z.infer<typeof KeywordDictionarySchema>;

export const AddonExtraTagSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/),
  parentTopicId: z.string().min(1),
  nameTh: z.string().min(1),
  nameEn: z.string().min(1),
});
export type AddonExtraTag = z.infer<typeof AddonExtraTagSchema>;

export const AddonManifestSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, 'Addon ID must be lowercase kebab-case'),
  targetPackId: z.string().min(1),
  nameTh: z.string().min(1),
  shortNameTh: z.string().min(1),
  descriptionTh: z.string().min(1),
  version: z.string().min(1),
  extraTaxonomyTags: z.array(AddonExtraTagSchema).default([]),
  sourceUrls: z.array(z.string().url()).default([]),
  verifiedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type AddonManifest = z.infer<typeof AddonManifestSchema>;

export const ProfileSectionSchema = z.object({
  id: z.string().min(1).optional(),
  labelTh: z.string().min(1),
  tagPattern: z.string().min(1),
  items: z.number().int().positive(),
  scorePerItem: z.number().positive(),
  weightNote: z.string().optional(),
});
export type ProfileSection = z.infer<typeof ProfileSectionSchema>;

export const ProfilePassCriteriaSchema = z.object({
  overallPercent: z.number().min(0).max(100),
  phaseAPercent: z.number().min(0).max(100).optional(),
  phaseAEnglishPercent: z.number().min(0).max(100).optional(),
  sectionMinPercent: z.record(z.string(), z.number().min(0).max(100)).optional(),
  descriptionTh: z.string().min(1),
});
export type ProfilePassCriteria = z.infer<typeof ProfilePassCriteriaSchema>;

export const AgencyTypeSchema = z.enum([
  'central-ocsc',
  'local-dla',
  'bma',
  'university',
  'public-org',
  'custom',
]);
export type AgencyType = z.infer<typeof AgencyTypeSchema>;

export const AgencyProfileSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, 'Profile ID must be lowercase kebab-case'),
  packId: z.string().min(1).default('phase-b-computer-core'),
  nameTh: z.string().min(1),
  shortNameTh: z.string().min(1),
  agencyType: AgencyTypeSchema,
  examYearBe: z.string().optional(),
  sourceUrls: z.array(z.string().url()).default([]),
  verifiedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sections: z.array(ProfileSectionSchema).min(1),
  addons: z.array(z.string()).default([]),
  timeLimitMin: z.number().int().positive(),
  passCriteria: ProfilePassCriteriaSchema,
  includesPhaseA: z.boolean().default(false),
  phaseAPackId: z.string().default('pak-kor'),
  phaseATimeLimitMin: z.number().int().positive().optional(),
  hasWrittenOrPracticalComponent: z.boolean().default(false),
  writtenComponentNoteTh: z.string().optional(),
  notes: z.string().default(''),
  isCustom: z.boolean().optional(),
});
export type AgencyProfile = z.infer<typeof AgencyProfileSchema>;

export const PassageGroupsFileSchema = z.array(PassageGroupSchema);
export const QuestionsFileSchema = z.array(QuestionSchema);
export const WrittenQuestionsFileSchema = z.array(WrittenQuestionSchema);
export const FlashcardsFileSchema = z.array(FlashcardSchema);

export interface LoadedAddon {
  manifest: AddonManifest;
  questions: Question[];
  writtenQuestions: WrittenQuestion[];
  lessons: ParsedLesson[];
  flashcards: LawFlashcard[];
}

export interface LoadedExamPack {
  manifest: PackManifest;
  blueprint: ExamBlueprint;
  taxonomy?: TaxonomyFile;
  keywordDictionary?: KeywordDictionary;
  passages: PassageGroup[];
  passagesById: Record<string, PassageGroup>;
  lessons: ParsedLesson[];
  questions: Question[];
  questionsById: Record<string, Question>;
  writtenQuestions: WrittenQuestion[];
  writtenQuestionsById: Record<string, WrittenQuestion>;
  flashcards: LawFlashcard[];
  appliedAddons?: AddonManifest[];
  activeProfile?: AgencyProfile;
}
