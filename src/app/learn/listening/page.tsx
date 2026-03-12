'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Headphones, CheckCircle2, XCircle } from 'lucide-react';

interface ListeningExercise {
  id: string;
  audioText: string;
  speed: string;
  questions: Array<{
    question: string;
    options: string[];
    correctAnswer: string;
  }>;
}

export default function ListeningPage() {
  const [exercises, setExercises] = useState<ListeningExercise[]>([]);
  const [current, setCurrent] = useState(0);
  const [played, setPlayed] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [loading, setLoading] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  async function loadExercises() {
    setLoading(true);
    setCurrent(0);
    setScore({ correct: 0, total: 0 });
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_assessment',
          data: { skillType: 'listening', difficulty: 50, count: 5 },
        }),
      });
      const data = await res.json();
      setExercises(Array.isArray(data) ? data : []);
    } catch { setExercises([]); }
    finally { setLoading(false); }
  }

  function playAudio() {
    const ex = exercises[current];
    const u = new SpeechSynthesisUtterance(ex.audioText);
    u.lang = 'en-US';
    u.rate = ex.speed === 'slow' ? 0.75 : 0.95;
    speechSynthesis.speak(u);
    setPlayed(true);
  }

  function handleSelect(option: string) {
    if (showAnswer) return;
    setSelected(option);
    setShowAnswer(true);
    const q = exercises[current].questions?.[0];
    const correct = option === q?.correctAnswer;
    setScore((s) => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }));
  }

  function next() {
    setPlayed(false);
    setSelected(null);
    setShowAnswer(false);
    setCurrent((c) => c + 1);
  }

  if (!exercises.length && !loading) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20 space-y-4">
        <h1 className="text-2xl font-bold">听力练习</h1>
        <p className="text-muted-foreground">Listening Comprehension</p>
        <p className="text-sm text-muted-foreground">使用浏览器TTS播放英语，锻炼听力理解能力</p>
        <Button onClick={loadExercises} size="lg">开始练习</Button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (current >= exercises.length) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20 space-y-4">
        <h1 className="text-2xl font-bold">完成!</h1>
        <p className="text-4xl font-bold text-primary">{score.correct}/{score.total}</p>
        <Button onClick={loadExercises}>再来一组</Button>
      </div>
    );
  }

  const ex = exercises[current];
  const q = ex.questions?.[0];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">听力练习</h1>
        <Badge>{current + 1}/{exercises.length}</Badge>
      </div>

      <Card>
        <CardContent className="p-6 space-y-4">
          <Button variant="outline" className="w-full py-8" onClick={playAudio}>
            <Headphones className="mr-2 h-6 w-6" />
            {played ? '再听一次 Replay' : '点击播放 Play'}
          </Button>

          {played && q && (
            <div className="space-y-2">
              <p className="font-medium">{q.question}</p>
              {q.options.map((opt, i) => {
                let cls = 'hover:bg-accent';
                if (showAnswer) {
                  if (opt === q.correctAnswer) cls = 'bg-green-100';
                  else if (opt === selected) cls = 'bg-red-100';
                }
                return (
                  <button key={i}
                    className={`w-full text-left p-3 rounded border text-sm ${cls}`}
                    onClick={() => handleSelect(opt)}
                  >
                    {opt}
                    {showAnswer && opt === q.correctAnswer && <CheckCircle2 className="inline ml-2 h-4 w-4 text-green-500" />}
                  </button>
                );
              })}
              {showAnswer && (
                <>
                  <div className="p-3 bg-muted rounded-lg text-sm mt-3">
                    <strong>原文:</strong> {ex.audioText}
                  </div>
                  <Button onClick={next} className="w-full mt-2">下一题 Next</Button>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
