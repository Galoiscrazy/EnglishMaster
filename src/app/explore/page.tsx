'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Newspaper, BookOpen, MessageSquare, Lightbulb,
  Loader2, ExternalLink, Volume2, ChevronRight,
} from 'lucide-react';

interface Article {
  title: string;
  content: string;
  source: string;
  difficulty: string;
  wordCount: number;
  vocabulary: Array<{ word: string; definition: string }>;
  comprehensionQuestions: Array<{
    question: string;
    options: string[];
    correctAnswer: string;
  }>;
}

export default function ExplorePage() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(false);
  const [idiomOfDay, setIdiomOfDay] = useState<{
    expression: string;
    meaning: string;
    meaningCn: string;
    example: string;
    origin: string;
  } | null>(null);

  async function loadContent(category: string) {
    setSelectedCategory(category);
    setLoading(true);
    setArticle(null);

    try {
      const res = await fetch('/api/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, level: 'B1' }),
      });
      const data = await res.json();
      setArticle(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function loadIdiom() {
    setLoading(true);
    try {
      const res = await fetch('/api/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: 'idiom', level: 'B1' }),
      });
      const data = await res.json();
      setIdiomOfDay(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function speakText(text: string) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.9;
    speechSynthesis.speak(utterance);
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">探索频道</h1>
        <p className="text-muted-foreground">Explore English Content</p>
        <p className="mt-2 text-sm text-muted-foreground">
          发现有趣的英语内容，AI 自动分级并生成练习
        </p>
      </div>

      {/* Idiom of the day */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-yellow-500" />
              今日习语 Idiom of the Day
            </h3>
            <Button variant="outline" size="sm" onClick={loadIdiom}>
              换一个
            </Button>
          </div>
          {idiomOfDay ? (
            <div className="space-y-2">
              <p className="text-xl font-bold text-primary flex items-center gap-2">
                &ldquo;{idiomOfDay.expression}&rdquo;
                <button onClick={() => speakText(idiomOfDay.expression)}>
                  <Volume2 className="h-4 w-4 text-muted-foreground hover:text-primary" />
                </button>
              </p>
              <p className="text-sm"><strong>Meaning:</strong> {idiomOfDay.meaning}</p>
              <p className="text-sm"><strong>含义:</strong> {idiomOfDay.meaningCn}</p>
              <p className="text-sm"><strong>Example:</strong> {idiomOfDay.example}</p>
              {idiomOfDay.origin && (
                <p className="text-xs text-muted-foreground">Origin: {idiomOfDay.origin}</p>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              点击"换一个"按钮获取今日习语
            </p>
          )}
        </CardContent>
      </Card>

      {/* Category grid */}
      {!selectedCategory && (
        <div className="grid gap-4 md:grid-cols-2">
          {[
            { id: 'news', icon: Newspaper, label: '新闻时事', labelEn: 'News', desc: '了解世界大事，学习正式英语' },
            { id: 'lifestyle', icon: BookOpen, label: '生活方式', labelEn: 'Lifestyle', desc: '日常生活、美食、旅行话题' },
            { id: 'opinion', icon: MessageSquare, label: '观点评论', labelEn: 'Opinions', desc: '学习如何表达观点和辩论' },
            { id: 'technology', icon: Lightbulb, label: '科技文化', labelEn: 'Tech & Culture', desc: '科技趋势与流行文化' },
          ].map((cat) => (
            <Card
              key={cat.id}
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => loadContent(cat.id)}
            >
              <CardContent className="flex items-center gap-4 p-6">
                <div className="rounded-full bg-primary/10 p-3">
                  <cat.icon className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold">{cat.label}</h3>
                  <p className="text-sm text-muted-foreground">{cat.labelEn}</p>
                  <p className="text-xs text-muted-foreground mt-1">{cat.desc}</p>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="text-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">AI 正在准备内容...</p>
        </div>
      )}

      {/* Article display */}
      {article && selectedCategory && (
        <div className="space-y-4">
          <Button variant="ghost" onClick={() => { setSelectedCategory(null); setArticle(null); }}>
            ← 返回
          </Button>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 mb-2">
                <Badge>{article.difficulty}</Badge>
                <Badge variant="outline">{article.wordCount} words</Badge>
              </div>
              <CardTitle>{article.title}</CardTitle>
              {article.source && (
                <CardDescription>Source: {article.source}</CardDescription>
              )}
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="prose prose-sm max-w-none">
                <p className="leading-relaxed whitespace-pre-wrap">{article.content}</p>
              </div>

              {/* Key vocabulary */}
              {article.vocabulary?.length > 0 && (
                <div className="p-4 bg-muted rounded-lg">
                  <h3 className="font-semibold mb-3">📝 重点词汇 Key Vocabulary</h3>
                  <div className="grid gap-2 md:grid-cols-2">
                    {article.vocabulary.map((v, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm">
                        <button onClick={() => speakText(v.word)}>
                          <Volume2 className="h-3 w-3 text-muted-foreground" />
                        </button>
                        <span className="font-medium text-primary">{v.word}</span>
                        <span className="text-muted-foreground">- {v.definition}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Comprehension questions */}
              {article.comprehensionQuestions?.length > 0 && (
                <ComprehensionQuiz questions={article.comprehensionQuestions} />
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

function ComprehensionQuiz({
  questions,
}: {
  questions: Array<{
    question: string;
    options: string[];
    correctAnswer: string;
  }>;
}) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="space-y-4">
      <h3 className="font-semibold">📖 阅读理解 Comprehension Check</h3>
      {questions.map((q, i) => (
        <div key={i} className="p-3 border rounded-lg">
          <p className="text-sm font-medium mb-2">{q.question}</p>
          <div className="space-y-1">
            {q.options.map((opt, j) => {
              const selected = answers[i] === opt;
              const isCorrect = opt === q.correctAnswer;
              let cls = 'hover:bg-accent';
              if (submitted) {
                if (isCorrect) cls = 'bg-green-100';
                else if (selected) cls = 'bg-red-100';
              } else if (selected) {
                cls = 'bg-primary/10';
              }
              return (
                <button
                  key={j}
                  className={`w-full text-left p-2 rounded text-sm border ${cls}`}
                  onClick={() => !submitted && setAnswers({ ...answers, [i]: opt })}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      {!submitted ? (
        <Button onClick={() => setSubmitted(true)} disabled={Object.keys(answers).length < questions.length}>
          检查答案 Check
        </Button>
      ) : (
        <p className="text-sm font-medium">
          得分: {questions.filter((q, i) => answers[i] === q.correctAnswer).length} / {questions.length}
        </p>
      )}
    </div>
  );
}
