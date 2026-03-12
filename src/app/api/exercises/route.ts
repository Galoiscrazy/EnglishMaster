import { NextRequest, NextResponse } from 'next/server';
import { db, COLLECTIONS, initializeDatabase, updateStreak } from '@/db';

interface DailyProgressRecord {
  id?: number;
  date: string;
  skillType: string;
  exercisesCompleted: number;
  timeSpentMinutes: number;
  scoreAverage: number | null;
}

interface DailyTaskRecord {
  id?: number;
  date: string;
  tasks: unknown[];
  summary: string;
}

export async function GET() {
  initializeDatabase();
  const today = new Date().toISOString().split('T')[0];
  const record = db.findOne<DailyTaskRecord>(
    COLLECTIONS.DAILY_TASKS,
    (r) => r.date === today
  );
  if (record) {
    return NextResponse.json(record);
  }
  return NextResponse.json({ tasks: [], summary: '', date: today });
}

export async function POST(req: NextRequest) {
  try {
    initializeDatabase();
    const body = await req.json();

    if (body.tasks) {
      const today = new Date().toISOString().split('T')[0];
      db.upsert<DailyTaskRecord>(
        COLLECTIONS.DAILY_TASKS,
        (r) => r.date === today,
        { date: today, tasks: body.tasks, summary: body.summary || '' }
      );
      return NextResponse.json({ success: true });
    }

    if (body.exerciseResult) {
      const { skillType, exerciseType, userAnswer, correctAnswer, score, aiFeedback, timeSpent } = body.exerciseResult;

      db.insert(COLLECTIONS.EXERCISE_RECORDS, {
        skillType,
        exerciseType,
        userAnswer,
        correctAnswer,
        score,
        aiFeedback,
        timeSpentSeconds: timeSpent,
        completedAt: new Date().toISOString(),
      });

      // Update learning streak
      updateStreak();

      // Update daily progress
      const today = new Date().toISOString().split('T')[0];
      const existing = db.findOne<DailyProgressRecord>(
        COLLECTIONS.DAILY_PROGRESS,
        (r) => r.date === today && r.skillType === skillType
      );

      if (existing) {
        const newCount = (existing.exercisesCompleted || 0) + 1;
        const newTime = (existing.timeSpentMinutes || 0) + Math.ceil((timeSpent || 0) / 60);
        const newAvg = existing.scoreAverage
          ? (existing.scoreAverage * existing.exercisesCompleted + score) / newCount
          : score;

        db.update<DailyProgressRecord>(
          COLLECTIONS.DAILY_PROGRESS,
          (r) => r.date === today && r.skillType === skillType,
          { exercisesCompleted: newCount, timeSpentMinutes: newTime, scoreAverage: newAvg }
        );
      } else {
        db.insert(COLLECTIONS.DAILY_PROGRESS, {
          date: today,
          skillType,
          exercisesCompleted: 1,
          timeSpentMinutes: Math.ceil((timeSpent || 0) / 60),
          scoreAverage: score,
        });
      }

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  } catch (error) {
    console.error('Exercise API error:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
