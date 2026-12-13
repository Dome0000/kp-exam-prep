import type {
  AgencyProfile,
  BlueprintExamSpec,
  BlueprintLevel,
  LoadedExamPack,
} from '@/packs/schema';
import type { MockPhaseSegment } from '@/db/database';

export interface SubjectScoreResult {
  subjectId: string;
  subjectName: string;
  shortName: string;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  score: number;
  maxScore: number;
  percentage: number;
  passThreshold: number;
  passed: boolean;
}

export interface TopicScoreResult {
  topicId: string;
  topicName: string;
  subjectId: string;
  totalQuestions: number;
  correctCount: number;
  percentage: number;
}

export interface ExamScoreReport {
  packId: string;
  examId: string;
  examName: string;
  levelId: string;
  levelName: string;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  totalScore: number;
  maxScore: number;
  overallPercentage: number;
  totalTimeSpentSeconds: number;
  averageTimePerItemSeconds: number;
  requiresAllSubjectsPass: boolean;
  passed: boolean;
  passDescriptionTh?: string;
  profileId?: string;
  subjectResults: SubjectScoreResult[];
  topicResults: TopicScoreResult[];
  phaseBreakdown?: {
    phaseA: ExamScoreReport;
    phaseB: ExamScoreReport;
  };
}

export function scoreMockExam(
  pack: LoadedExamPack,
  exam: BlueprintExamSpec,
  level: BlueprintLevel,
  questionIds: string[],
  answers: Record<string, number>,
  totalTimeSpentSeconds = 0,
): ExamScoreReport {
  const subjectMap = new Map(pack.manifest.subjects.map((s) => [s.id, s]));
  const quotaMap = new Map(exam.subjects.map((q) => [q.subjectId, q]));

  const topicMap = new Map<string, { name: string; subjectId: string }>();
  for (const subject of pack.manifest.subjects) {
    for (const topic of subject.topics) {
      topicMap.set(topic.id, { name: topic.name, subjectId: subject.id });
    }
  }

  const subjectAcc = new Map<
    string,
    { total: number; answered: number; correct: number; pointsPerItem: number }
  >();
  for (const quota of exam.subjects) {
    subjectAcc.set(quota.subjectId, {
      total: 0,
      answered: 0,
      correct: 0,
      pointsPerItem: quota.pointsPerItem,
    });
  }

  const topicAcc = new Map<string, { subjectId: string; total: number; correct: number }>();

  let totalQuestions = 0;
  let answeredCount = 0;
  let correctCount = 0;

  for (const qId of questionIds) {
    const question = pack.questionsById[qId];
    if (!question) continue;

    totalQuestions += 1;
    const selected = answers[qId];
    const isAnswered = selected !== undefined;
    const isCorrect = selected === question.answer;

    if (isAnswered) answeredCount += 1;
    if (isCorrect) correctCount += 1;

    const existingSubj = subjectAcc.get(question.subject) ?? {
      total: 0,
      answered: 0,
      correct: 0,
      pointsPerItem: quotaMap.get(question.subject)?.pointsPerItem ?? 2,
    };
    existingSubj.total += 1;
    if (isAnswered) existingSubj.answered += 1;
    if (isCorrect) existingSubj.correct += 1;
    subjectAcc.set(question.subject, existingSubj);

    const existingTopic = topicAcc.get(question.topic) ?? {
      subjectId: question.subject,
      total: 0,
      correct: 0,
    };
    existingTopic.total += 1;
    if (isCorrect) existingTopic.correct += 1;
    topicAcc.set(question.topic, existingTopic);
  }

  const subjectResults: SubjectScoreResult[] = [];
  let totalScore = 0;
  let maxScore = 0;

  for (const quota of exam.subjects) {
    const acc = subjectAcc.get(quota.subjectId);
    const subject = subjectMap.get(quota.subjectId);
    if (!acc || !subject || acc.total === 0) continue;

    const score = acc.correct * acc.pointsPerItem;
    const subjMaxScore = acc.total * acc.pointsPerItem;
    const percentage = subjMaxScore > 0 ? (score / subjMaxScore) * 100 : 0;
    const passThreshold = level.subjectPassThresholds[quota.subjectId] ?? 60;
    const passed = percentage + 1e-9 >= passThreshold;

    totalScore += score;
    maxScore += subjMaxScore;

    subjectResults.push({
      subjectId: subject.id,
      subjectName: subject.name,
      shortName: subject.shortName,
      totalQuestions: acc.total,
      answeredCount: acc.answered,
      correctCount: acc.correct,
      score,
      maxScore: subjMaxScore,
      percentage,
      passThreshold,
      passed,
    });
  }

  const topicResults: TopicScoreResult[] = Array.from(topicAcc.entries())
    .map(([topicId, acc]) => ({
      topicId,
      topicName: topicMap.get(topicId)?.name ?? topicId,
      subjectId: acc.subjectId,
      totalQuestions: acc.total,
      correctCount: acc.correct,
      percentage: acc.total > 0 ? (acc.correct / acc.total) * 100 : 0,
    }))
    .sort((a, b) => a.percentage - b.percentage);

  const overallPercentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
  const overallPassOk =
    level.overallPassPercent === undefined || overallPercentage + 1e-9 >= level.overallPassPercent;
  const passed =
    subjectResults.length > 0 &&
    overallPassOk &&
    (exam.requiresAllSubjectsPass ? subjectResults.every((s) => s.passed) : true);

  const safeElapsed = Math.max(0, Math.round(totalTimeSpentSeconds));
  const avgDenom = answeredCount > 0 ? answeredCount : totalQuestions;
  const averageTimePerItemSeconds = avgDenom > 0 ? Math.round(safeElapsed / avgDenom) : 0;

  return {
    packId: pack.manifest.id,
    examId: exam.id,
    examName: exam.name,
    levelId: level.id,
    levelName: level.name,
    totalQuestions,
    answeredCount,
    correctCount,
    totalScore,
    maxScore,
    overallPercentage,
    totalTimeSpentSeconds: safeElapsed,
    averageTimePerItemSeconds,
    requiresAllSubjectsPass: exam.requiresAllSubjectsPass,
    passed,
    subjectResults,
    topicResults,
  };
}

/**
 * Scores a Phase B Agency Profile mock exam using exact per-section `scorePerItem`
 * and official overall/section pass thresholds from `profile.passCriteria`.
 */
export function scoreProfileMockExam(
  pack: LoadedExamPack,
  profile: AgencyProfile,
  questionIds: string[],
  answers: Record<string, number>,
  sectionAssignments: Record<string, string> = {},
  totalTimeSpentSeconds = 0,
  examNameOverride?: string,
): ExamScoreReport {
  const sectionMap = new Map(
    profile.sections.map((s, idx) => [s.id ?? `sec-${idx + 1}`, s]),
  );

  const topicMap = new Map<string, { name: string; subjectId: string }>();
  for (const subject of pack.manifest.subjects) {
    for (const topic of subject.topics) {
      topicMap.set(topic.id, { name: topic.name, subjectId: subject.id });
    }
  }

  const sectionAcc = new Map<
    string,
    { labelTh: string; total: number; answered: number; correct: number; scorePerItem: number }
  >();
  for (const [secId, sec] of sectionMap.entries()) {
    sectionAcc.set(secId, {
      labelTh: sec.labelTh,
      total: 0,
      answered: 0,
      correct: 0,
      scorePerItem: sec.scorePerItem,
    });
  }

  const topicAcc = new Map<string, { subjectId: string; total: number; correct: number }>();

  let totalQuestions = 0;
  let answeredCount = 0;
  let correctCount = 0;

  for (const qId of questionIds) {
    const q = pack.questionsById[qId];
    if (!q) continue;

    totalQuestions += 1;
    const selected = answers[qId];
    const isAnswered = selected !== undefined;
    const isCorrect = selected === q.answer;
    if (isAnswered) answeredCount += 1;
    if (isCorrect) correctCount += 1;

    const assignedSecId = sectionAssignments[qId] ?? Array.from(sectionMap.keys())[0] ?? 'sec-1';
    const secAcc = sectionAcc.get(assignedSecId);
    if (secAcc) {
      secAcc.total += 1;
      if (isAnswered) secAcc.answered += 1;
      if (isCorrect) secAcc.correct += 1;
    }

    const existingTopic = topicAcc.get(q.topic) ?? {
      subjectId: q.subject,
      total: 0,
      correct: 0,
    };
    existingTopic.total += 1;
    if (isCorrect) existingTopic.correct += 1;
    topicAcc.set(q.topic, existingTopic);
  }

  const subjectResults: SubjectScoreResult[] = [];
  let totalScore = 0;
  let maxScore = 0;
  let allSectionMinsPassed = true;

  for (const [secId, acc] of sectionAcc.entries()) {
    if (acc.total === 0) continue;
    const score = acc.correct * acc.scorePerItem;
    const secMaxScore = acc.total * acc.scorePerItem;
    const percentage = secMaxScore > 0 ? (score / secMaxScore) * 100 : 0;
    const minPct =
      profile.passCriteria.sectionMinPercent?.[secId] ?? profile.passCriteria.overallPercent;
    const passed = percentage + 1e-9 >= minPct;
    if (profile.passCriteria.sectionMinPercent?.[secId] !== undefined && !passed) {
      allSectionMinsPassed = false;
    }

    totalScore += score;
    maxScore += secMaxScore;

    subjectResults.push({
      subjectId: secId,
      subjectName: acc.labelTh,
      shortName: acc.labelTh.slice(0, 28),
      totalQuestions: acc.total,
      answeredCount: acc.answered,
      correctCount: acc.correct,
      score,
      maxScore: secMaxScore,
      percentage,
      passThreshold: minPct,
      passed,
    });
  }

  const topicResults: TopicScoreResult[] = Array.from(topicAcc.entries())
    .map(([topicId, acc]) => ({
      topicId,
      topicName: topicMap.get(topicId)?.name ?? topicId,
      subjectId: acc.subjectId,
      totalQuestions: acc.total,
      correctCount: acc.correct,
      percentage: acc.total > 0 ? (acc.correct / acc.total) * 100 : 0,
    }))
    .sort((a, b) => a.percentage - b.percentage);

  const overallPercentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
  const passed =
    totalQuestions > 0 &&
    overallPercentage + 1e-9 >= profile.passCriteria.overallPercent &&
    allSectionMinsPassed;

  const safeElapsed = Math.max(0, Math.round(totalTimeSpentSeconds));
  const avgDenom = answeredCount > 0 ? answeredCount : totalQuestions;
  const averageTimePerItemSeconds = avgDenom > 0 ? Math.round(safeElapsed / avgDenom) : 0;

  return {
    packId: pack.manifest.id,
    examId: `profile:${profile.id}`,
    examName: examNameOverride ?? `จำลองสอบ ภาค ข. — ${profile.nameTh}`,
    levelId: 'practitioner',
    levelName: profile.shortNameTh,
    profileId: profile.id,
    totalQuestions,
    answeredCount,
    correctCount,
    totalScore,
    maxScore,
    overallPercentage,
    totalTimeSpentSeconds: safeElapsed,
    averageTimePerItemSeconds,
    requiresAllSubjectsPass: false,
    passed,
    passDescriptionTh: profile.passCriteria.descriptionTh,
    subjectResults,
    topicResults,
  };
}

/**
 * Scores a combined 2-phase mock exam (ภาค ก. + ภาค ข.) with independent pass verdicts.
 * Overall pass requires passing BOTH ภาค ก. and ภาค ข.
 */
export function scoreCombinedMockExam(params: {
  phaseAPack: LoadedExamPack;
  phaseAExam: BlueprintExamSpec;
  phaseALevel: BlueprintLevel;
  phaseBPack: LoadedExamPack;
  profile: AgencyProfile;
  phaseSegments: MockPhaseSegment[];
  answers: Record<string, number>;
  sectionAssignments: Record<string, string>;
}): ExamScoreReport {
  const {
    phaseAPack,
    phaseAExam,
    phaseALevel,
    phaseBPack,
    profile,
    phaseSegments,
    answers,
    sectionAssignments,
  } = params;

  const segA = phaseSegments.find((s) => s.phase === 'phase-a') ?? phaseSegments[0]!;
  const segB = phaseSegments.find((s) => s.phase === 'phase-b') ?? phaseSegments[1]!;

  const elapsedA = Math.max(1, segA.durationSeconds - segA.remainingSeconds);
  const elapsedB = Math.max(1, segB.durationSeconds - segB.remainingSeconds);

  const reportA = scoreMockExam(
    phaseAPack,
    phaseAExam,
    phaseALevel,
    segA.questionIds,
    answers,
    elapsedA,
  );
  const reportB = scoreProfileMockExam(
    phaseBPack,
    profile,
    segB.questionIds,
    answers,
    sectionAssignments,
    elapsedB,
    `ภาค ข. (${profile.shortNameTh})`,
  );

  const totalQuestions = reportA.totalQuestions + reportB.totalQuestions;
  const answeredCount = reportA.answeredCount + reportB.answeredCount;
  const correctCount = reportA.correctCount + reportB.correctCount;
  const totalScore = reportA.totalScore + reportB.totalScore;
  const maxScore = reportA.maxScore + reportB.maxScore;
  const overallPercentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
  const totalTimeSpentSeconds = elapsedA + elapsedB;
  const avgDenom = answeredCount > 0 ? answeredCount : totalQuestions;

  return {
    packId: phaseBPack.manifest.id,
    examId: `combined:${profile.id}`,
    examName: `จำลองสอบรวม ภาค ก. + ภาค ข. — ${profile.shortNameTh}`,
    levelId: phaseALevel.id,
    levelName: `รวม 2 ภาค (${profile.shortNameTh})`,
    profileId: profile.id,
    totalQuestions,
    answeredCount,
    correctCount,
    totalScore,
    maxScore,
    overallPercentage,
    totalTimeSpentSeconds,
    averageTimePerItemSeconds: avgDenom > 0 ? Math.round(totalTimeSpentSeconds / avgDenom) : 0,
    requiresAllSubjectsPass: true,
    passed: reportA.passed && reportB.passed,
    passDescriptionTh: profile.passCriteria.descriptionTh,
    subjectResults: [
      {
        subjectId: 'phase-a-summary',
        subjectName: `ภาค ก. (${phaseAExam.shortName})`,
        shortName: 'ภาค ก.',
        totalQuestions: reportA.totalQuestions,
        answeredCount: reportA.answeredCount,
        correctCount: reportA.correctCount,
        score: reportA.totalScore,
        maxScore: reportA.maxScore,
        percentage: reportA.overallPercentage,
        passThreshold: profile.passCriteria.phaseAPercent ?? 60,
        passed: reportA.passed,
      },
      {
        subjectId: 'phase-b-summary',
        subjectName: `ภาค ข. (${profile.shortNameTh})`,
        shortName: 'ภาค ข.',
        totalQuestions: reportB.totalQuestions,
        answeredCount: reportB.answeredCount,
        correctCount: reportB.correctCount,
        score: reportB.totalScore,
        maxScore: reportB.maxScore,
        percentage: reportB.overallPercentage,
        passThreshold: profile.passCriteria.overallPercent,
        passed: reportB.passed,
      },
    ],
    topicResults: [...reportB.topicResults, ...reportA.topicResults].sort(
      (a, b) => a.percentage - b.percentage,
    ),
    phaseBreakdown: {
      phaseA: reportA,
      phaseB: reportB,
    },
  };
}
