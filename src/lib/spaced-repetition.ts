/**
 * SM-2 Spaced Repetition Algorithm
 * Based on SuperMemo 2 algorithm by Piotr Wozniak
 */

export interface SM2Result {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewDate: string;
}

/**
 * Calculate next review parameters using SM-2 algorithm
 * @param quality - User's self-assessment (0-5)
 *   0: Complete blackout
 *   1: Wrong, but recognized on reveal
 *   2: Wrong, but easy to recall on reveal
 *   3: Correct with difficulty
 *   4: Correct with hesitation
 *   5: Perfect recall
 * @param currentEaseFactor - Current ease factor (min 1.3)
 * @param currentIntervalDays - Current interval in days
 * @param currentRepetitions - Current repetition count
 */
export function calculateSM2(
  quality: number,
  currentEaseFactor: number,
  currentIntervalDays: number,
  currentRepetitions: number
): SM2Result {
  // Clamp quality to 0-5
  quality = Math.max(0, Math.min(5, Math.round(quality)));

  let easeFactor = currentEaseFactor;
  let intervalDays: number;
  let repetitions: number;

  if (quality >= 3) {
    // Correct response
    if (currentRepetitions === 0) {
      intervalDays = 1;
    } else if (currentRepetitions === 1) {
      intervalDays = 6;
    } else {
      intervalDays = Math.round(currentIntervalDays * easeFactor);
    }
    repetitions = currentRepetitions + 1;
  } else {
    // Incorrect response - reset
    repetitions = 0;
    intervalDays = 1;
  }

  // Update ease factor
  easeFactor =
    easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  easeFactor = Math.max(1.3, easeFactor);

  // Calculate next review date
  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + intervalDays);

  return {
    easeFactor: Math.round(easeFactor * 100) / 100,
    intervalDays,
    repetitions,
    nextReviewDate: nextDate.toISOString().split('T')[0],
  };
}

/**
 * Convert a 0-100 score to SM-2 quality rating (0-5)
 */
export function scoreToQuality(score: number): number {
  if (score >= 95) return 5;
  if (score >= 80) return 4;
  if (score >= 60) return 3;
  if (score >= 40) return 2;
  if (score >= 20) return 1;
  return 0;
}
