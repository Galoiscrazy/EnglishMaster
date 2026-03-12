'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';

interface GrammarQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export default function GrammarPage() {
  const [questions, setQuestions] = useState<GrammarQuestion[]>([]);
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [loading, setLoading] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  async function loadQuestions() {
    setLoading(true);
    setCurrent(0);
    setScore({ correct: 0, total: 0 });
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_assessment',
          data: { skillType: 'grammar', difficulty: 50, count: 8 },
        }),
      });
      const data = await res.json();
      setQuestions(Array.isArray(data) ? data : []);
    } catch {
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  }

  function handleSelect(option: string) {
    if (showAnswer) return;
    setSelected(option);
    setShowAnswer(true);
    const q = questions[current];
    const isCorrect = option === q.correctAnswer;
    setScore((s) => ({
      correct: s.correct + (isCorrect ? 1 : 0),
      total: s.total + 1,
    }));
    fetch('/api/exercises', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        exerciseResult: {
          skillType: 'grammar',
          exerciseType: 'grammar_correction',
          userAnswer: option,
          correctAnswer: q.correctAnswer,
          score: isCorrect ? 100 : 0,
          timeSpent: 30,
        },
      }),
    });
  }

  function nextQuestion() {
    setSelected(null);
    setShowAnswer(false);
    setCurrent((c) => c + 1);
  }

  if (questions.length === 0 && !loading) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20 space-y-4">
        <h1 className="text-2xl font-bold">语法练习</h1>
        <p className="text-muted-foreground">Grammar Practice</p>
        <Button onClick={loadQuestions} size="lg">
          开始练习 Start Practice
        </Button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">AI 正在生成语法题目...</span>
      </div>
    );
  }

  if (current >= questions.length) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20 space-y-4">
        <h1 className="text-2xl font-bold">练习完成！</h1>
        <p className="text-4xl font-bold text-primary">
          {score.correct}/{score.total}
        </p>
        <p className="text-muted-foreground">正确率: {Math.round((score.correct / score.total) * 100)}%</p>
        <Button onClick={loadQuestions}>再来一组 Try Again</Button>
      </div>
    );
  }

  const q = questions[current];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">语法练习</h1>
          <p className="text-muted-foreground">Grammar Practice</p>
        </div>
        <Badge>{current + 1}/{questions.length}</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{q.question}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {q.options.map((opt, i) => {
            let cls = 'hover:bg-accent';
            if (showAnswer) {
              if (opt === q.correctAnswer) cls = 'bg-green-100 border-green-400';
              else if (opt === selected) cls = 'bg-red-100 border-red-400';
            } else if (opt === selected) {
              cls = 'bg-primary/10';
            }
            return (
              <button
                key={i}
                className={`w-full text-left p-3 rounded-lg border text-sm transition-colors ${cls}`}
                onClick={() => handleSelect(opt)}
              >
                {opt}
                {showAnswer && opt === q.correctAnswer && <CheckCircle2 className="inline ml-2 h-4 w-4 text-green-500" />}
                {showAnswer && opt === selected && opt !== q.correctAnswer && <XCircle className="inline ml-2 h-4 w-4 text-red-500" />}
              </button>
            );
          })}
          {showAnswer && q.explanation && (
            <div className="mt-4 p-3 bg-blue-50 rounded-lg text-sm">
              <strong>解析:</strong> {q.explanation}
            </div>
          )}
          {showAnswer && (
            <Button onClick={nextQuestion} className="mt-4 w-full">
              {current < questions.length - 1 ? '下一题 Next' : '查看结果 Results'}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
