import type {
  BlueprintExamSpec,
  BlueprintLevel,
  LoadedExamPack,
} from '@/packs/schema';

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
  subjectResults: SubjectScoreResult[];
  topicResults: TopicScoreResult[];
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
