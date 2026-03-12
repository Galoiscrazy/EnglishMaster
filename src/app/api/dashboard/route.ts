import { NextResponse } from 'next/server';
import { db, COLLECTIONS, initializeDatabase } from '@/db';
import { calculateOverallScore, calculateOverallCEFR } from '@/lib/scoring';
import type { SkillType } from '@/types';

interface SkillScoreRecord {
  id: number;
  skillType: string;
  score: number;
  cefrLevel: string;
  assessedAt: string;
}

interface DailyProgressRecord {
  id: number;
  date: string;
  skillType: string;
  exercisesCompleted: number;
  timeSpentMinutes: number;
  scoreAverage: number | null;
}

interface StreakRecord {
  id: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
}

export async function GET() {
  try {
    initializeDatabase();

    // Get all skill scores, sorted by date desc
    const allScores = db.getAll<SkillScoreRecord>(COLLECTIONS.SKILL_SCORES)
      .sort((a, b) => (b.assessedAt || '').localeCompare(a.assessedAt || ''));

    // Build skill map (latest score per skill)
    const skillMap: Partial<Record<SkillType, number>> = {};
    const seen = new Set<string>();
    for (const s of allScores) {
      if (!seen.has(s.skillType)) {
        seen.add(s.skillType);
        skillMap[s.skillType as SkillType] = s.score;
      }
    }

    const hasAssessment = Object.keys(skillMap).length > 0;

    // Get streak
    const streakRecords = db.getAll<StreakRecord>(COLLECTIONS.STREAKS);
    const streak = streakRecords[0]?.currentStreak ?? 0;

    // Get today's progress
    const today = new Date().toISOString().split('T')[0];
    const todayRecords = db.filter<DailyProgressRecord>(
      COLLECTIONS.DAILY_PROGRESS,
      (r) => r.date === today
    );
    const todayExercises = todayRecords.reduce((sum, r) => sum + (r.exercisesCompleted || 0), 0);
    const todayMinutes = todayRecords.reduce((sum, r) => sum + (r.timeSpentMinutes || 0), 0);

    // Calculate overall
    const overallScore = calculateOverallScore(skillMap as Record<SkillType, number>);
    const overallLevel = hasAssessment ? calculateOverallCEFR(skillMap as Record<SkillType, number>) : null;

    return NextResponse.json({
      hasAssessment,
      overallLevel,
      overallScore,
      skills: {
        vocabulary: skillMap.vocabulary ?? 0,
        grammar: skillMap.grammar ?? 0,
        reading: skillMap.reading ?? 0,
        writing: skillMap.writing ?? 0,
        listening: skillMap.listening ?? 0,
        speaking: skillMap.speaking ?? 0,
        culture: skillMap.culture ?? 0,
      },
      streak,
      todayMinutes,
      todayExercises,
      recentImprovement: 0,
    });
  } catch (error) {
    console.error('Dashboard API error:', error);
    return NextResponse.json(
      { error: 'Failed to load dashboard data' },
      { status: 500 }
    );
  }
}
