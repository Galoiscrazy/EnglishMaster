import { SkillType, CEFRLevel, SKILL_WEIGHTS, scoreToCEFR } from '@/types';

export interface SkillProfile {
  vocabulary: number;
  grammar: number;
  reading: number;
  writing: number;
  listening: number;
  speaking: number;
  culture: number;
}

/**
 * Calculate weighted overall score from individual skill scores
 */
export function calculateOverallScore(scores: Partial<SkillProfile>): number {
  let totalWeight = 0;
  let weightedSum = 0;

  for (const [skill, weight] of Object.entries(SKILL_WEIGHTS)) {
    const score = scores[skill as SkillType];
    if (score !== undefined) {
      weightedSum += score * weight;
      totalWeight += weight;
    }
  }

  if (totalWeight === 0) return 0;
  return Math.round(weightedSum / totalWeight);
}

/**
 * Calculate overall CEFR level from skill scores
 */
export function calculateOverallCEFR(scores: Partial<SkillProfile>): CEFRLevel {
  const overall = calculateOverallScore(scores);
  return scoreToCEFR(overall);
}

/**
 * Identify weakest skills that need the most work
 */
export function identifyWeakSkills(
  scores: SkillProfile,
  count: number = 3
): SkillType[] {
  return (Object.entries(scores) as [SkillType, number][])
    .sort((a, b) => a[1] - b[1])
    .slice(0, count)
    .map(([skill]) => skill);
}

/**
 * Calculate score improvement over time
 */
export function calculateImprovement(
  oldScores: Partial<SkillProfile>,
  newScores: Partial<SkillProfile>
): Partial<Record<SkillType, number>> {
  const improvement: Partial<Record<SkillType, number>> = {};
  for (const skill of Object.keys(SKILL_WEIGHTS) as SkillType[]) {
    if (oldScores[skill] !== undefined && newScores[skill] !== undefined) {
      improvement[skill] = newScores[skill]! - oldScores[skill]!;
    }
  }
  return improvement;
}

/**
 * Estimate time to reach target level based on current pace
 */
export function estimateTimeToTarget(
  currentScore: number,
  targetLevel: CEFRLevel,
  weeklyImprovementRate: number = 2 // average score points per week
): number {
  const targetScores: Record<CEFRLevel, number> = {
    A1: 16, A2: 33, B1: 50, B2: 67, C1: 84, C2: 100,
  };
  const target = targetScores[targetLevel];
  const gap = target - currentScore;
  if (gap <= 0) return 0;
  return Math.ceil(gap / weeklyImprovementRate); // weeks
}
