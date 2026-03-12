export type SkillType =
  | 'vocabulary'
  | 'grammar'
  | 'reading'
  | 'writing'
  | 'listening'
  | 'speaking'
  | 'culture';

export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type ContentType =
  | 'news'
  | 'blog'
  | 'culture'
  | 'social'
  | 'dialogue'
  | 'humor';

export type CultureTopic =
  | 'holiday'
  | 'social_norm'
  | 'humor'
  | 'food'
  | 'sports'
  | 'history'
  | 'pop_culture'
  | 'business_etiquette'
  | 'daily_life';

export type ExerciseType =
  | 'multiple_choice'
  | 'fill_blank'
  | 'writing'
  | 'listening'
  | 'speaking'
  | 'reading_comprehension'
  | 'grammar_correction'
  | 'translation'
  | 'idiom_match'
  | 'scenario_roleplay'
  | 'culture_quiz';

export interface SkillScore {
  id: number;
  skillType: SkillType;
  score: number;
  cefrLevel: CEFRLevel;
  assessedAt: string;
}

export interface AssessmentQuestion {
  id: string;
  type: ExerciseType;
  skillType: SkillType;
  difficulty: number; // 1-100
  question: string;
  options?: string[];
  correctAnswer?: string;
  audioText?: string; // For TTS listening exercises
  passage?: string; // For reading exercises
  context?: string; // Additional context
}

export interface AssessmentResult {
  skillType: SkillType;
  score: number;
  cefrLevel: CEFRLevel;
  details: {
    totalQuestions: number;
    correct: number;
    breakdown: Record<string, number>;
  };
  feedback: string;
}

export interface VocabularyCard {
  id: number;
  word: string;
  phonetic: string;
  definitionEn: string;
  definitionCn: string;
  exampleSentence: string;
  contextNote: string;
  difficultyLevel: number;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewDate: string;
  lastReviewedAt: string | null;
}

export interface DailyTask {
  id: string;
  skillType: SkillType;
  title: string;
  titleCn: string;
  description: string;
  exerciseType: ExerciseType;
  estimatedMinutes: number;
  completed: boolean;
}

export interface LearningPlan {
  id: number;
  skillType: SkillType;
  targetLevel: CEFRLevel;
  dailyTasks: DailyTask[];
  startDate: string;
  targetDate: string;
  status: 'active' | 'completed' | 'paused';
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  feedback?: string;
  timestamp: string;
}

export interface ImmersionScenario {
  id: string;
  title: string;
  titleCn: string;
  description: string;
  descriptionCn: string;
  aiRole: string;
  difficulty: CEFRLevel;
  category: string;
  systemPrompt: string;
}

export const SKILL_LABELS: Record<SkillType, { en: string; cn: string }> = {
  vocabulary: { en: 'Vocabulary', cn: '词汇' },
  grammar: { en: 'Grammar', cn: '语法' },
  reading: { en: 'Reading', cn: '阅读' },
  writing: { en: 'Writing', cn: '写作' },
  listening: { en: 'Listening', cn: '听力' },
  speaking: { en: 'Speaking', cn: '口语' },
  culture: { en: 'Culture', cn: '文化' },
};

export const CEFR_RANGES: Record<CEFRLevel, { min: number; max: number; label: string }> = {
  A1: { min: 0, max: 16, label: '入门级' },
  A2: { min: 17, max: 33, label: '基础级' },
  B1: { min: 34, max: 50, label: '中级' },
  B2: { min: 51, max: 67, label: '中高级' },
  C1: { min: 68, max: 84, label: '高级' },
  C2: { min: 85, max: 100, label: '精通级' },
};

export function scoreToCEFR(score: number): CEFRLevel {
  if (score <= 16) return 'A1';
  if (score <= 33) return 'A2';
  if (score <= 50) return 'B1';
  if (score <= 67) return 'B2';
  if (score <= 84) return 'C1';
  return 'C2';
}

export const SKILL_WEIGHTS: Record<SkillType, number> = {
  vocabulary: 0.12,
  grammar: 0.12,
  reading: 0.18,
  writing: 0.18,
  listening: 0.13,
  speaking: 0.15,
  culture: 0.12,
};
