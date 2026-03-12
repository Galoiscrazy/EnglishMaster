import { NextRequest, NextResponse } from 'next/server';
import { db, COLLECTIONS, initializeDatabase } from '@/db';

interface SkillScoreRecord {
  id?: number;
  skillType: string;
  score: number;
  cefrLevel: string;
  assessedAt: string;
}

export async function POST(req: NextRequest) {
  try {
    initializeDatabase();
    const { skillType, score, cefrLevel } = await req.json();

    db.insert(COLLECTIONS.SKILL_SCORES, {
      skillType,
      score,
      cefrLevel,
      assessedAt: new Date().toISOString(),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Assessment save error:', error);
    return NextResponse.json({ error: 'Failed to save assessment' }, { status: 500 });
  }
}

export async function GET() {
  try {
    initializeDatabase();
    const scores = db.getAll<SkillScoreRecord>(COLLECTIONS.SKILL_SCORES);

    const latest: Record<string, { score: number; cefrLevel: string; assessedAt: string }> = {};
    for (const s of scores) {
      if (!latest[s.skillType] || s.assessedAt > latest[s.skillType].assessedAt) {
        latest[s.skillType] = { score: s.score, cefrLevel: s.cefrLevel, assessedAt: s.assessedAt };
      }
    }

    return NextResponse.json({ scores: latest, history: scores });
  } catch (error) {
    console.error('Assessment fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch assessment data' }, { status: 500 });
  }
}
