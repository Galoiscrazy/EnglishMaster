import { NextRequest, NextResponse } from 'next/server';
import { db, COLLECTIONS, initializeDatabase } from '@/db';

interface ChatRecord {
  id?: number;
  sessionId: string;
  scenario: string;
  role: string;
  message: string;
  aiFeedback: string;
  createdAt: string;
}

export async function POST(req: NextRequest) {
  try {
    initializeDatabase();
    const { sessionId, scenario, role, message, aiFeedback } = await req.json();

    db.insert(COLLECTIONS.CHAT_HISTORY, {
      sessionId,
      scenario,
      role,
      message,
      aiFeedback,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Chat history save error:', error);
    return NextResponse.json({ error: 'Failed to save chat' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    initializeDatabase();
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('sessionId');

    if (sessionId) {
      const messages = db.filter<ChatRecord>(COLLECTIONS.CHAT_HISTORY, (r) => r.sessionId === sessionId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      return NextResponse.json({ messages });
    }

    const recent = db.getAll<ChatRecord>(COLLECTIONS.CHAT_HISTORY)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 50);

    return NextResponse.json({ messages: recent });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch chat history' }, { status: 500 });
  }
}
