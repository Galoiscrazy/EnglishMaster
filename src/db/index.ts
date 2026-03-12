import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getFilePath(collection: string): string {
  return path.join(DATA_DIR, `${collection}.json`);
}

function readCollection<T>(collection: string): T[] {
  ensureDataDir();
  const filePath = getFilePath(collection);
  if (!fs.existsSync(filePath)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw) as T[];
  } catch {
    return [];
  }
}

function writeCollection<T>(collection: string, data: T[]): void {
  ensureDataDir();
  const filePath = getFilePath(collection);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

export const db = {
  getAll<T>(collection: string): T[] {
    return readCollection<T>(collection);
  },

  findOne<T>(collection: string, predicate: (item: T) => boolean): T | undefined {
    return readCollection<T>(collection).find(predicate);
  },

  filter<T>(collection: string, predicate: (item: T) => boolean): T[] {
    return readCollection<T>(collection).filter(predicate);
  },

  insert<T extends Record<string, unknown>>(collection: string, record: T): T & { id: number } {
    const records = readCollection<T & { id: number }>(collection);
    const maxId = records.reduce((max, r) => Math.max(max, r.id || 0), 0);
    const newRecord = { ...record, id: maxId + 1 } as T & { id: number };
    records.push(newRecord);
    writeCollection(collection, records);
    return newRecord;
  },

  update<T extends { id?: number }>(
    collection: string,
    predicate: (item: T) => boolean,
    updates: Partial<T>
  ): T | undefined {
    const records = readCollection<T>(collection);
    const index = records.findIndex(predicate);
    if (index === -1) return undefined;
    records[index] = { ...records[index], ...updates };
    writeCollection(collection, records);
    return records[index];
  },

  upsert<T extends Record<string, unknown>>(
    collection: string,
    predicate: (item: T) => boolean,
    record: T
  ): T {
    const records = readCollection<T & { id: number }>(collection);
    const index = records.findIndex(predicate);
    if (index >= 0) {
      records[index] = { ...records[index], ...record };
      writeCollection(collection, records);
      return records[index];
    }
    const maxId = records.reduce((max, r) => Math.max(max, r.id || 0), 0);
    const newRecord = { ...record, id: maxId + 1 } as T & { id: number };
    records.push(newRecord);
    writeCollection(collection, records);
    return newRecord;
  },
};

export const COLLECTIONS = {
  SKILL_SCORES: 'skill_scores',
  EXERCISE_RECORDS: 'exercise_records',
  DAILY_PROGRESS: 'daily_progress',
  STREAKS: 'streaks',
  CHAT_HISTORY: 'chat_history',
  VOCABULARY_CARDS: 'vocabulary_cards',
  CULTURE_NOTES: 'culture_notes',
  IDIOMS: 'idioms',
  DAILY_TASKS: 'daily_tasks',
  LEARNING_PLANS: 'learning_plans',
} as const;

export function initializeDatabase() {
  ensureDataDir();

  // Ensure streaks record exists
  const streaks = readCollection<{ id: number }>(COLLECTIONS.STREAKS);
  if (streaks.length === 0) {
    writeCollection(COLLECTIONS.STREAKS, [
      { id: 1, currentStreak: 0, longestStreak: 0, lastActiveDate: null },
    ]);
  }
}

// Update streak when user completes an exercise
export function updateStreak() {
  const streaks = readCollection<{
    id: number;
    currentStreak: number;
    longestStreak: number;
    lastActiveDate: string | null;
  }>(COLLECTIONS.STREAKS);

  if (streaks.length === 0) return;

  const streak = streaks[0];
  const today = new Date().toISOString().split('T')[0];

  if (streak.lastActiveDate === today) return; // Already updated today

  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

  if (streak.lastActiveDate === yesterday) {
    streak.currentStreak += 1;
  } else if (streak.lastActiveDate !== today) {
    streak.currentStreak = 1; // Reset streak (gap of >1 day)
  }

  streak.longestStreak = Math.max(streak.longestStreak, streak.currentStreak);
  streak.lastActiveDate = today;
  writeCollection(COLLECTIONS.STREAKS, streaks);
}

// Export all data as a single JSON object for backup
export function exportAllData(): Record<string, unknown[]> {
  ensureDataDir();
  const allData: Record<string, unknown[]> = {};
  for (const [, collectionName] of Object.entries(COLLECTIONS)) {
    allData[collectionName] = readCollection(collectionName);
  }
  allData._exportedAt = [{ timestamp: new Date().toISOString(), version: '1.0' }];
  return allData;
}

// Import data from a backup JSON object
export function importAllData(data: Record<string, unknown[]>, mode: 'replace' | 'merge' = 'replace') {
  ensureDataDir();
  for (const [, collectionName] of Object.entries(COLLECTIONS)) {
    if (!data[collectionName]) continue;
    if (mode === 'replace') {
      writeCollection(collectionName, data[collectionName]);
    } else {
      // Merge: append new records (by id)
      const existing = readCollection<{ id: number }>(collectionName);
      const existingIds = new Set(existing.map((r) => r.id));
      const incoming = data[collectionName] as Array<{ id: number }>;
      for (const record of incoming) {
        if (!existingIds.has(record.id)) {
          existing.push(record);
        }
      }
      writeCollection(collectionName, existing);
    }
  }
}
