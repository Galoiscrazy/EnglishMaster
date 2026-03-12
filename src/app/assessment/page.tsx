'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { SKILL_LABELS, type SkillType, type AssessmentResult, scoreToCEFR } from '@/types';
import {
  BookOpen,
  PenTool,
  BookText,
  Pencil,
  Headphones,
  Mic,
  Globe2,
  ChevronRight,
  CheckCircle2,
  Loader2,
  ArrowRight,
} from 'lucide-react';

const ASSESSMENT_STEPS: {
  skill: SkillType;
  icon: typeof BookOpen;
  description: string;
}[] = [
  { skill: 'vocabulary', icon: BookOpen, description: '测试词汇量和词义理解' },
  { skill: 'grammar', icon: PenTool, description: '测试语法知识和运用能力' },
  { skill: 'reading', icon: BookText, description: '测试阅读理解能力' },
  { skill: 'writing', icon: Pencil, description: '测试英语写作表达能力' },
  { skill: 'listening', icon: Headphones, description: '测试听力理解能力' },
  { skill: 'speaking', icon: Mic, description: '测试口语表达能力' },
  { skill: 'culture', icon: Globe2, description: '测试文化理解和社交能力' },
];

type Phase = 'intro' | 'testing' | 'results';

// Fallback questions when AI generation fails after retries
function getFallbackQuestions(skillType: SkillType): Record<string, unknown>[] | null {
  const fallbacks: Partial<Record<SkillType, Record<string, unknown>[]>> = {
    vocabulary: [
      { id: 'fv1', type: 'multiple_choice', question: "What does 'ubiquitous' mean?", options: ['Rare and unusual', 'Found everywhere', 'Very large', 'Extremely fast'], correctAnswer: 'Found everywhere', explanation: "Ubiquitous means 'present, appearing, or found everywhere'." },
      { id: 'fv2', type: 'multiple_choice', question: "Choose the word that best completes: 'The scientist made a ___ discovery.'", options: ['groundbreaking', 'grounded', 'breaking', 'grounds'], correctAnswer: 'groundbreaking', explanation: "Groundbreaking means innovative or pioneering." },
      { id: 'fv3', type: 'multiple_choice', question: "What is the synonym of 'diligent'?", options: ['Lazy', 'Careless', 'Hardworking', 'Slow'], correctAnswer: 'Hardworking', explanation: "Diligent means showing careful and persistent effort." },
      { id: 'fv4', type: 'multiple_choice', question: "What does 'ambiguous' mean?", options: ['Clear and direct', 'Open to more than one interpretation', 'Angry', 'Beautiful'], correctAnswer: 'Open to more than one interpretation', explanation: "Ambiguous means having more than one possible meaning." },
      { id: 'fv5', type: 'multiple_choice', question: "Choose the correct word: 'She showed great ___ during the crisis.'", options: ['composure', 'compose', 'composition', 'composite'], correctAnswer: 'composure', explanation: "Composure means calmness and self-control." },
    ],
    grammar: [
      { id: 'fg1', type: 'multiple_choice', question: "Which sentence is grammatically correct?", options: ['She don\'t like coffee.', 'She doesn\'t likes coffee.', 'She doesn\'t like coffee.', 'She not like coffee.'], correctAnswer: 'She doesn\'t like coffee.', explanation: "Third person singular uses 'doesn\'t' + base form verb." },
      { id: 'fg2', type: 'multiple_choice', question: "Choose the correct form: 'If I ___ rich, I would travel the world.'", options: ['am', 'was', 'were', 'be'], correctAnswer: 'were', explanation: "In second conditional (unreal present), we use 'were' for all subjects." },
      { id: 'fg3', type: 'multiple_choice', question: "Select the correct sentence:", options: ['He has went to the store.', 'He has gone to the store.', 'He has go to the store.', 'He have gone to the store.'], correctAnswer: 'He has gone to the store.', explanation: "Present perfect: has/have + past participle. 'Gone' is the past participle of 'go'." },
      { id: 'fg4', type: 'multiple_choice', question: "Which is correct? 'The book ___ on the table.'", options: ['is laying', 'is lying', 'is lied', 'is lain'], correctAnswer: 'is lying', explanation: "'Lie' (present participle: lying) means to be in a horizontal position. 'Lay' requires a direct object." },
      { id: 'fg5', type: 'multiple_choice', question: "Choose the correct relative pronoun: 'The person ___ called you left a message.'", options: ['which', 'whom', 'who', 'whose'], correctAnswer: 'who', explanation: "'Who' is used as a subject pronoun for people." },
    ],
    culture: [
      { id: 'fc1', type: 'multiple_choice', question: "In American culture, what does 'break a leg' mean?", options: ['A warning about danger', 'Good luck!', 'An insult', 'A medical emergency'], correctAnswer: 'Good luck!', explanation: "This idiom is commonly used to wish someone good luck, especially before a performance.", culturalNote: "Using literal translations from Chinese can cause confusion. Many English idioms have meanings very different from their literal words." },
      { id: 'fc2', type: 'multiple_choice', question: "At a dinner party in the US, what should you do when you finish eating?", options: ['Leave immediately', 'Place your napkin on the table and thank the host', 'Start cleaning the dishes right away', 'Ask for the bill'], correctAnswer: 'Place your napkin on the table and thank the host', explanation: "It is polite to place your napkin loosely on the table and compliment the host on the meal.", culturalNote: "Different from Chinese culture where offering to help clean up immediately is common." },
      { id: 'fc3', type: 'multiple_choice', question: "What does 'raining cats and dogs' mean?", options: ['Animals are falling from the sky', 'It is raining very heavily', 'There are many pets outside', 'The weather is unpredictable'], correctAnswer: 'It is raining very heavily', explanation: "This common English idiom means it is raining very heavily.", culturalNote: "English has many weather-related idioms." },
      { id: 'fc4', type: 'multiple_choice', question: "In a US workplace, which greeting is appropriate for a first meeting?", options: ['Hey dude, what\'s up?', 'Nice to meet you, I\'m [name].', 'You look tired today.', 'How much do you earn?'], correctAnswer: 'Nice to meet you, I\'m [name].', explanation: "A polite self-introduction is the standard for professional first meetings.", culturalNote: "Avoid personal questions about age, salary, or appearance in professional settings." },
      { id: 'fc5', type: 'multiple_choice', question: "What does 'RSVP' mean on an invitation?", options: ['Bring a gift', 'Dress formally', 'Please respond whether you will attend', 'Arrive early'], correctAnswer: 'Please respond whether you will attend', explanation: "RSVP comes from French and means the host needs to know if you are coming.", culturalNote: "It is considered rude to not RSVP when asked. Always respond, even if declining." },
    ],
  };

  return fallbacks[skillType] || null;
}

export default function AssessmentPage() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>('intro');
  const [currentStep, setCurrentStep] = useState(0);
  const [results, setResults] = useState<AssessmentResult[]>([]);
  const [questions, setQuestions] = useState<unknown[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [writingText, setWritingText] = useState('');
  const [adaptiveDifficulty, setAdaptiveDifficulty] = useState(50);
  const [error, setError] = useState<string | null>(null);

  const currentSkill = ASSESSMENT_STEPS[currentStep]?.skill;
  const progressPercent = ((currentStep + (currentQ / Math.max(questions.length, 1))) / ASSESSMENT_STEPS.length) * 100;

  async function startAssessment() {
    setPhase('testing');
    await loadQuestions(ASSESSMENT_STEPS[0].skill, 50);
  }

  async function loadQuestions(skillType: SkillType, difficulty: number, retryCount = 0) {
    setLoading(true);
    setCurrentQ(0);
    setAnswers({});
    setWritingText('');
    setError(null);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_assessment',
          data: { skillType, difficulty, count: 5 },
        }),
      });
      const data = await res.json();
      if (data.error) {
        // Auto-retry once on server error before showing error to user
        if (retryCount < 1) {
          console.warn(`[Assessment] Auto-retrying ${skillType} (attempt ${retryCount + 1})...`);
          return loadQuestions(skillType, difficulty, retryCount + 1);
        }
        setError(data.error);
        return;
      }
      // Handle both array and object (reading returns {passage, questions})
      if (Array.isArray(data)) {
        setQuestions(data);
      } else if (data.questions) {
        setQuestions(data.questions.map((q: Record<string, unknown>) => ({ ...q, passage: data.passage })));
      } else {
        setQuestions([data]);
      }
    } catch (err) {
      console.error('Failed to load questions:', err);
      // Auto-retry once on network error
      if (retryCount < 1) {
        console.warn(`[Assessment] Auto-retrying ${skillType} after error...`);
        return loadQuestions(skillType, difficulty, retryCount + 1);
      }
      // Use fallback questions after all retries exhausted
      const fallback = getFallbackQuestions(skillType);
      if (fallback) {
        console.warn(`[Assessment] Using fallback questions for ${skillType}`);
        setQuestions(fallback);
      } else {
        setError('AI 生成题目失败。可使用"跳过"继续其他部分的测评。');
      }
    } finally {
      setLoading(false);
    }
  }

  // Check if an answer matches the correctAnswer (handles both letter and text formats)
  function isAnswerCorrect(answer: string, correctAnswer: unknown, options: unknown[] | undefined): boolean {
    const correct = String(correctAnswer).trim();
    const ans = answer.trim();

    // Direct match (text-based correctAnswer)
    if (ans === correct) return true;

    // Letter-based correctAnswer: "A", "B", "C", "D"
    if (/^[A-Da-d]$/.test(correct) && options && Array.isArray(options)) {
      const letterIndex = correct.toUpperCase().charCodeAt(0) - 65; // A=0, B=1, C=2, D=3
      if (letterIndex >= 0 && letterIndex < options.length) {
        return ans === String(options[letterIndex]).trim();
      }
    }

    // Reverse: answer is text, check if it matches the option at correctAnswer index
    if (/^[A-Da-d]$/.test(ans) && options && Array.isArray(options)) {
      const letterIndex = ans.toUpperCase().charCodeAt(0) - 65;
      if (letterIndex >= 0 && letterIndex < options.length) {
        return correct === String(options[letterIndex]).trim();
      }
    }

    // Case-insensitive match as last resort
    if (ans.toLowerCase() === correct.toLowerCase()) return true;

    return false;
  }

  function handleAnswer(questionId: string, answer: string) {
    const newAnswers = { ...answers, [questionId]: answer };
    setAnswers(newAnswers);

    const q = questions[currentQ] as Record<string, unknown>;
    const isCorrect = isAnswerCorrect(answer, q.correctAnswer, q.options as unknown[]);

    // Adaptive difficulty
    if (isCorrect) {
      setAdaptiveDifficulty((d) => Math.min(100, d + 8));
    } else {
      setAdaptiveDifficulty((d) => Math.max(0, d - 5));
    }

    // Move to next question or finish skill
    if (currentQ < questions.length - 1) {
      setCurrentQ(currentQ + 1);
    } else {
      // Calculate score for this skill
      const totalCorrect = Object.entries(newAnswers).filter(([id, ans]) => {
        const question = questions.find((qq: unknown) => (qq as Record<string, unknown>).id === id) as Record<string, unknown> | undefined;
        return question ? isAnswerCorrect(ans, question.correctAnswer, question.options as unknown[]) : false;
      }).length;
      const score = Math.round((totalCorrect / questions.length) * 100);
      finishCurrentSkill(score);
    }
  }

  async function handleWritingSubmit() {
    setLoading(true);
    try {
      const q = questions[0] as Record<string, unknown>;
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'evaluate_writing',
          data: {
            prompt: q.prompt || q.question,
            text: writingText,
            level: scoreToCEFR(adaptiveDifficulty),
          },
        }),
      });
      const evaluation = await res.json();
      finishCurrentSkill(evaluation.overallScore || 50);
    } catch {
      finishCurrentSkill(50);
    } finally {
      setLoading(false);
    }
  }

  function finishCurrentSkill(score: number) {
    const cefrLevel = scoreToCEFR(score);
    const result: AssessmentResult = {
      skillType: currentSkill,
      score,
      cefrLevel,
      details: {
        totalQuestions: questions.length,
        correct: Math.round((score / 100) * questions.length),
        breakdown: {},
      },
      feedback: '',
    };
    const newResults = [...results, result];
    setResults(newResults);

    // Save score
    fetch('/api/assessment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        skillType: currentSkill,
        score,
        cefrLevel,
      }),
    });

    // Move to next skill or finish
    if (currentStep < ASSESSMENT_STEPS.length - 1) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      loadQuestions(ASSESSMENT_STEPS[nextStep].skill, adaptiveDifficulty);
    } else {
      setPhase('results');
    }
  }

  // Intro phase
  if (phase === 'intro') {
    return (
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold mb-2">英语水平测评</h1>
          <p className="text-lg text-muted-foreground">
            English Proficiency Assessment
          </p>
          <p className="mt-4 text-muted-foreground">
            我们将从七个维度全面评估你的英语能力，包括语言技能和文化理解。
            测评采用自适应难度——答对会提高难度，答错会降低难度，以精确定位你的水平。
          </p>
        </div>

        <div className="grid gap-3">
          {ASSESSMENT_STEPS.map((step, i) => (
            <Card key={step.skill}>
              <CardContent className="flex items-center gap-4 p-4">
                <div className="rounded-full bg-primary/10 p-2">
                  <step.icon className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">
                      {SKILL_LABELS[step.skill].cn}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {SKILL_LABELS[step.skill].en}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {step.description}
                  </p>
                </div>
                <Badge variant="outline">~3 min</Badge>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="text-center">
          <Button size="lg" onClick={startAssessment} className="px-8">
            开始测评 <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
          <p className="mt-2 text-sm text-muted-foreground">
            预计用时 20-30 分钟
          </p>
        </div>
      </div>
    );
  }

  // Results phase
  if (phase === 'results') {
    const overallScore = Math.round(
      results.reduce((sum, r) => sum + r.score, 0) / results.length
    );
    return (
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold mb-2">测评完成！</h1>
          <p className="text-muted-foreground">Assessment Complete</p>
          <div className="mt-6">
            <div className="text-6xl font-bold text-primary">
              {scoreToCEFR(overallScore)}
            </div>
            <p className="text-lg mt-2">综合评分: {overallScore}/100</p>
          </div>
        </div>

        <div className="space-y-3">
          {results.map((r) => (
            <Card key={r.skillType}>
              <CardContent className="flex items-center gap-4 p-4">
                <div className="w-20 text-sm font-medium">
                  {SKILL_LABELS[r.skillType].cn}
                </div>
                <div className="flex-1">
                  <Progress value={r.score} />
                </div>
                <div className="w-16 text-right">
                  <span className="font-bold">{r.score}</span>
                  <Badge className="ml-2" variant="secondary">{r.cefrLevel}</Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex gap-4 justify-center">
          <Button onClick={() => router.push('/learn')} size="lg">
            开始学习计划 <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
          <Button variant="outline" onClick={() => router.push('/progress')}>
            查看详细分析
          </Button>
        </div>
      </div>
    );
  }

  // Testing phase
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Progress bar */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Badge>{SKILL_LABELS[currentSkill].cn}</Badge>
            <span className="text-sm text-muted-foreground">
              {SKILL_LABELS[currentSkill].en}
            </span>
          </div>
          <span className="text-sm text-muted-foreground">
            {currentStep + 1} / {ASSESSMENT_STEPS.length}
          </span>
        </div>
        <Progress value={progressPercent} />
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
          <p className="text-muted-foreground">
            AI 正在生成{SKILL_LABELS[currentSkill].cn}测评题目...
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            首次加载可能需要 10-30 秒
          </p>
        </div>
      ) : error ? (
        <Card className="border-red-200">
          <CardContent className="text-center py-12 space-y-4">
            <p className="text-red-500 font-medium">题目加载失败</p>
            <p className="text-sm text-muted-foreground">{error}</p>
            <div className="flex gap-3 justify-center">
              <Button onClick={() => loadQuestions(currentSkill, adaptiveDifficulty)}>
                重试 Retry
              </Button>
              <Button
                variant="outline"
                onClick={() => finishCurrentSkill(Math.round(adaptiveDifficulty * 0.5))}
              >
                跳过此项 Skip
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : questions.length > 0 ? (
        <QuestionRenderer
          question={questions[currentQ] as Record<string, unknown>}
          skillType={currentSkill}
          questionIndex={currentQ}
          totalQuestions={questions.length}
          onAnswer={handleAnswer}
          writingText={writingText}
          onWritingChange={setWritingText}
          onWritingSubmit={handleWritingSubmit}
        />
      ) : null}
    </div>
  );
}

function QuestionRenderer({
  question,
  skillType,
  questionIndex,
  totalQuestions,
  onAnswer,
  writingText,
  onWritingChange,
  onWritingSubmit,
}: {
  question: Record<string, unknown>;
  skillType: SkillType;
  questionIndex: number;
  totalQuestions: number;
  onAnswer: (id: string, answer: string) => void;
  writingText: string;
  onWritingChange: (text: string) => void;
  onWritingSubmit: () => void;
}) {
  const id = question.id as string;

  // Writing prompt
  if (skillType === 'writing') {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">写作题</CardTitle>
          <CardDescription>
            {(question.prompt || question.question) as string}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <textarea
            className="w-full h-48 p-4 border rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="Write your response here..."
            value={writingText}
            onChange={(e) => onWritingChange(e.target.value)}
          />
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              {writingText.split(/\s+/).filter(Boolean).length} words
            </span>
            <Button onClick={onWritingSubmit} disabled={writingText.trim().length < 20}>
              提交 Submit
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Listening exercise
  if (skillType === 'listening' && question.audioText) {
    return (
      <ListeningQuestion
        question={question}
        onAnswer={onAnswer}
        questionIndex={questionIndex}
        totalQuestions={totalQuestions}
      />
    );
  }

  // Multiple choice (default for vocabulary, grammar, reading, culture)
  const passage = question.passage as string | undefined;
  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle className="text-lg">
            {questionIndex + 1} / {totalQuestions}
          </CardTitle>
        </div>
        {passage && (
          <div className="mt-4 p-4 bg-muted rounded-lg text-sm leading-relaxed max-h-60 overflow-y-auto">
            {passage}
          </div>
        )}
        <CardDescription className="mt-4 text-base text-foreground">
          {question.question as string}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {(question.options as string[])?.map((option, i) => (
            <button
              key={i}
              className="w-full text-left p-3 rounded-lg border hover:bg-accent hover:border-primary transition-colors"
              onClick={() => onAnswer(id, option)}
            >
              <span className="font-medium mr-2">
                {String.fromCharCode(65 + i)}.
              </span>
              {option}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function ListeningQuestion({
  question,
  onAnswer,
  questionIndex,
  totalQuestions,
}: {
  question: Record<string, unknown>;
  onAnswer: (id: string, answer: string) => void;
  questionIndex: number;
  totalQuestions: number;
}) {
  const [played, setPlayed] = useState(false);

  function playAudio() {
    const utterance = new SpeechSynthesisUtterance(question.audioText as string);
    utterance.lang = 'en-US';
    utterance.rate = (question.speed as string) === 'slow' ? 0.8 : 1;
    speechSynthesis.speak(utterance);
    setPlayed(true);
  }

  const subQuestions = question.questions as Array<Record<string, unknown>> | undefined;
  const q = subQuestions?.[0] || question;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">
          听力题 {questionIndex + 1} / {totalQuestions}
        </CardTitle>
        <CardDescription>
          点击播放按钮听取音频，然后回答问题
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button
          variant="outline"
          className="w-full py-8"
          onClick={playAudio}
        >
          <Headphones className="mr-2 h-6 w-6" />
          {played ? '再听一次 Play Again' : '播放 Play'}
        </Button>

        {played && (
          <div className="space-y-2">
            <p className="font-medium">{q.question as string}</p>
            {(q.options as string[])?.map((option, i) => (
              <button
                key={i}
                className="w-full text-left p-3 rounded-lg border hover:bg-accent hover:border-primary transition-colors"
                onClick={() => onAnswer(question.id as string, option)}
              >
                <span className="font-medium mr-2">
                  {String.fromCharCode(65 + i)}.
                </span>
                {option}
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
