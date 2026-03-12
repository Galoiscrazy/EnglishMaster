import { NextRequest, NextResponse } from 'next/server';
import { exportAllData, importAllData, initializeDatabase } from '@/db';

// GET: Export all data as JSON backup
export async function GET() {
  try {
    initializeDatabase();
    const data = exportAllData();
    return new NextResponse(JSON.stringify(data, null, 2), {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="englishmaster-backup-${new Date().toISOString().split('T')[0]}.json"`,
      },
    });
  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json({ error: 'Failed to export data' }, { status: 500 });
  }
}

// POST: Import data from JSON backup
export async function POST(req: NextRequest) {
  try {
    initializeDatabase();
    const body = await req.json();

    // Validate backup structure
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid backup file format' }, { status: 400 });
    }

    const mode = (body._importMode as 'replace' | 'merge') || 'replace';

    // Remove meta fields before import
    const cleanData = { ...body };
    delete cleanData._importMode;
    delete cleanData._exportedAt;

    importAllData(cleanData, mode);

    return NextResponse.json({
      success: true,
      mode,
      collections: Object.keys(cleanData).length,
    });
  } catch (error) {
    console.error('Import error:', error);
    return NextResponse.json({ error: 'Failed to import data' }, { status: 500 });
  }
}
