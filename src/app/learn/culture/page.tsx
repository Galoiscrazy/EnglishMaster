'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Globe2, PartyPopper, Utensils, Users, Briefcase,
  Laugh, Trophy, Landmark, ShoppingBag, Loader2,
  ChevronRight, CheckCircle2, XCircle,
} from 'lucide-react';

const CULTURE_TOPICS = [
  { id: 'social_norm', icon: Users, label: '社交礼仪', labelEn: 'Social Etiquette', color: 'text-blue-500' },
  { id: 'humor', icon: Laugh, label: '幽默与讽刺', labelEn: 'Humor & Sarcasm', color: 'text-yellow-500' },
  { id: 'holiday', icon: PartyPopper, label: '节日文化', labelEn: 'Holidays', color: 'text-red-500' },
  { id: 'food', icon: Utensils, label: '饮食文化', labelEn: 'Food Culture', color: 'text-orange-500' },
  { id: 'daily_life', icon: ShoppingBag, label: '日常生活', labelEn: 'Daily Life', color: 'text-green-500' },
  { id: 'business_etiquette', icon: Briefcase, label: '职场文化', labelEn: 'Business Culture', color: 'text-purple-500' },
  { id: 'pop_culture', icon: Trophy, label: '流行文化', labelEn: 'Pop Culture', color: 'text-pink-500' },
  { id: 'history', icon: Landmark, label: '历史与价值观', labelEn: 'History & Values', color: 'text-amber-700' },
];

interface CultureContent {
  title: string;
  content: string;
  chineseNotes: string;
  culturalComparison: string;
  commonMistakes: string[];
  practicalTips: string[];
  quiz: Array<{
    question: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
  }>;
}

export default function CulturePage() {
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [content, setContent] = useState<CultureContent | null>(null);
  const [loading, setLoading] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [nativeInput, setNativeInput] = useState('');
  const [nativeResult, setNativeResult] = useState<{
    original: string;
    nativeVersions: string[];
    explanation: string;
    thinkingPattern: string;
    culturalContext: string;
  } | null>(null);
  const [nativeLoading, setNativeLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadCultureContent(topicId: string) {
    setSelectedTopic(topicId);
    setContent(null);
    setShowQuiz(false);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_culture_content',
          data: { topic: topicId, level: 'B1' },
        }),
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
      } else {
        setContent(data);
      }
    } catch (err) {
      console.error('Failed to load culture content:', err);
      setError('AI 服务连接失败，请确认服务器已启动');
    } finally {
      setLoading(false);
    }
  }

  async function checkNativeExpression() {
    if (!nativeInput.trim()) return;
    setNativeLoading(true);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'native_expression',
          data: { chinglish: nativeInput },
        }),
      });
      const data = await res.json();
      setNativeResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setNativeLoading(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">文化浸润</h1>
        <p className="text-muted-foreground">Culture & Mindset Immersion</p>
        <p className="mt-2 text-sm text-muted-foreground">
          语言不只是词汇和语法——了解文化、社交礼仪和思维方式，才能真正像母语者一样表达
        </p>
      </div>

      {/* Native Expression Checker */}
      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Globe2 className="h-5 w-5 text-primary" />
            地道表达检测器 Native Expression Checker
          </CardTitle>
          <CardDescription>
            输入你想说的英语，看看母语者会怎么说
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              className="flex-1 px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="输入英语句子... e.g. I very like this movie"
              value={nativeInput}
              onChange={(e) => setNativeInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && checkNativeExpression()}
            />
            <Button onClick={checkNativeExpression} disabled={nativeLoading}>
              {nativeLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : '检测'}
            </Button>
          </div>

          {nativeResult && (
            <div className="p-4 bg-muted rounded-lg space-y-3 text-sm">
              <div>
                <span className="font-medium text-red-500">你说的: </span>
                {nativeResult.original}
              </div>
              <div>
                <span className="font-medium text-green-600">母语者会说: </span>
                {nativeResult.nativeVersions?.map((v, i) => (
                  <div key={i} className="ml-4">• {v}</div>
                ))}
              </div>
              <div>
                <span className="font-medium">为什么: </span>
                {nativeResult.explanation}
              </div>
              <div>
                <span className="font-medium">中文思维模式: </span>
                {nativeResult.thinkingPattern}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Topic grid */}
      {!selectedTopic && (
        <div className="grid gap-4 md:grid-cols-2">
          {CULTURE_TOPICS.map((topic) => (
            <Card
              key={topic.id}
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => loadCultureContent(topic.id)}
            >
              <CardContent className="flex items-center gap-4 p-6">
                <div className="rounded-full bg-muted p-3">
                  <topic.icon className={`h-6 w-6 ${topic.color}`} />
                </div>
                <div>
                  <h3 className="font-semibold">{topic.label}</h3>
                  <p className="text-sm text-muted-foreground">{topic.labelEn}</p>
                </div>
                <ChevronRight className="ml-auto h-5 w-5 text-muted-foreground" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="text-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">AI 正在准备文化内容...（首次加载可能需要 30-60 秒）</p>
        </div>
      )}

      {/* Error state */}
      {error && selectedTopic && !loading && (
        <div className="space-y-4">
          <Button variant="ghost" onClick={() => { setSelectedTopic(null); setError(null); }}>
            ← 返回主题列表
          </Button>
          <Card className="border-red-200">
            <CardContent className="text-center py-8">
              <p className="text-red-500 font-medium mb-2">内容加载失败</p>
              <p className="text-sm text-muted-foreground mb-4">{error}</p>
              <Button onClick={() => loadCultureContent(selectedTopic)}>重试 Retry</Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Content display */}
      {content && selectedTopic && (
        <div className="space-y-6">
          <Button variant="ghost" onClick={() => { setSelectedTopic(null); setContent(null); }}>
            ← 返回主题列表
          </Button>

          <Card>
            <CardHeader>
              <CardTitle>{content.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Main content in English */}
              <div>
                <h3 className="font-semibold mb-2 text-primary">English Content</h3>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{content.content}</p>
              </div>

              {/* Chinese notes */}
              <div className="p-4 bg-blue-50 rounded-lg">
                <h3 className="font-semibold mb-2">💡 中文要点</h3>
                <p className="text-sm">{content.chineseNotes}</p>
              </div>

              {/* Cultural comparison */}
              <div className="p-4 bg-orange-50 rounded-lg">
                <h3 className="font-semibold mb-2">🔄 中英文化对比</h3>
                <p className="text-sm">{content.culturalComparison}</p>
              </div>

              {/* Common mistakes */}
              {content.commonMistakes?.length > 0 && (
                <div className="p-4 bg-red-50 rounded-lg">
                  <h3 className="font-semibold mb-2">⚠️ 常见错误</h3>
                  <ul className="space-y-1">
                    {content.commonMistakes.map((m, i) => (
                      <li key={i} className="text-sm">• {m}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Practical tips */}
              {content.practicalTips?.length > 0 && (
                <div className="p-4 bg-green-50 rounded-lg">
                  <h3 className="font-semibold mb-2">✅ 实用建议</h3>
                  <ul className="space-y-1">
                    {content.practicalTips.map((t, i) => (
                      <li key={i} className="text-sm">• {t}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Quiz */}
              {content.quiz?.length > 0 && (
                <div>
                  <Button
                    variant="outline"
                    onClick={() => setShowQuiz(!showQuiz)}
                  >
                    {showQuiz ? '隐藏测验' : '文化小测验 Take Quiz'}
                  </Button>

                  {showQuiz && (
                    <div className="mt-4 space-y-4">
                      {content.quiz.map((q, i) => (
                        <div key={i} className="p-4 border rounded-lg">
                          <p className="font-medium mb-3">{q.question}</p>
                          <div className="space-y-2">
                            {q.options.map((opt, j) => {
                              const selected = quizAnswers[i] === opt;
                              const isCorrect = opt === q.correctAnswer;
                              let bg = 'hover:bg-accent';
                              if (quizSubmitted) {
                                if (isCorrect) bg = 'bg-green-100 border-green-400';
                                else if (selected && !isCorrect) bg = 'bg-red-100 border-red-400';
                              } else if (selected) {
                                bg = 'bg-primary/10 border-primary';
                              }

                              return (
                                <button
                                  key={j}
                                  className={`w-full text-left p-2 rounded border text-sm transition-colors ${bg}`}
                                  onClick={() => {
                                    if (!quizSubmitted) {
                                      setQuizAnswers({ ...quizAnswers, [i]: opt });
                                    }
                                  }}
                                >
                                  {opt}
                                  {quizSubmitted && isCorrect && (
                                    <CheckCircle2 className="inline ml-2 h-4 w-4 text-green-500" />
                                  )}
                                  {quizSubmitted && selected && !isCorrect && (
                                    <XCircle className="inline ml-2 h-4 w-4 text-red-500" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                          {quizSubmitted && (
                            <p className="mt-2 text-sm text-muted-foreground">
                              {q.explanation}
                            </p>
                          )}
                        </div>
                      ))}
                      {!quizSubmitted && (
                        <Button onClick={() => setQuizSubmitted(true)}>
                          提交答案 Submit
                        </Button>
                      )}
                      {quizSubmitted && (
                        <div className="text-center">
                          <p className="font-medium">
                            得分:{' '}
                            {content.quiz.filter((q, i) => quizAnswers[i] === q.correctAnswer).length}{' '}
                            / {content.quiz.length}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
