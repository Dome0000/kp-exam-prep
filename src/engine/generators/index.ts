import type { DifficultyLevel, Question } from '@/packs/schema';
import { generateNumberSeriesQuestion } from './numberSeriesGenerator';
import { generatePercentageQuestion } from './percentageGenerator';

export type GeneratorKind = 'number-series' | 'percentage' | 'mixed';

export function generateProceduralQuestions(params: {
  kind: GeneratorKind;
  seed: number;
  count: number;
  difficulty?: DifficultyLevel;
}): Question[] {
  const results: Question[] = [];
  for (let i = 0; i < params.count; i += 1) {
    const resolvedKind =
      params.kind === 'mixed' ? (i % 2 === 0 ? 'number-series' : 'percentage') : params.kind;
    if (resolvedKind === 'number-series') {
      results.push(generateNumberSeriesQuestion(params.seed, i, params.difficulty));
    } else {
      results.push(generatePercentageQuestion(params.seed, i, params.difficulty));
    }
  }
  return results;
}
