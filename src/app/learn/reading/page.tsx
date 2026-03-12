'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Volume2, CheckCircle2, XCircle } from 'lucide-react';

export default function ReadingPage() {
  const [passage, setPassage] = useState('');
  const [questions, setQuestions] = useState<Array<{
    id: string; question: string; options: string[]; correctAnswer: string; explanation?: string;
  }>>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function loadReading() {
    setLoading(true);
    setSubmitted(false);
    setAnswers({});
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_assessment',
          data: { skillType: 'reading', difficulty: 50, count: 4 },
        }),
      });
      const data = await res.json();
      if (data.passage) {
        setPassage(data.passage);
        setQuestions(data.questions || []);
      } else if (Array.isArray(data) && data[0]?.passage) {
        setPassage(data[0].passage);
        setQuestions(data);
      }
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }

  function speakText(text: string) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.9;
    speechSynthesis.speak(u);
  }

  const correctCount = questions.filter((q, i) => answers[i] === q.correctAnswer).length;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">阅读理解</h1>
          <p className="text-muted-foreground">Reading Comprehension</p>
        </div>
        <Button onClick={loadReading} disabled={loading} variant="outline">
          {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
          {passage ? '换一篇' : '获取文章'}
        </Button>
      </div>

      {passage && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              阅读下文 Read the Passage
              <Button variant="ghost" size="sm" onClick={() => speakText(passage)}>
                <Volume2 className="h-4 w-4 mr-1" /> 朗读
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{passage}</p>
          </CardContent>
        </Card>
      )}

      {questions.length > 0 && (
        <div className="space-y-4">
          {questions.map((q, i) => (
            <Card key={i}>
              <CardContent className="p-4 space-y-2">
                <p className="font-medium text-sm">{i + 1}. {q.question}</p>
                {q.options.map((opt, j) => {
                  let cls = 'hover:bg-accent';
                  if (submitted) {
                    if (opt === q.correctAnswer) cls = 'bg-green-100';
                    else if (opt === answers[i] && opt !== q.correctAnswer) cls = 'bg-red-100';
                  } else if (opt === answers[i]) cls = 'bg-primary/10';
                  return (
                    <button key={j}
                      className={`w-full text-left p-2 rounded border text-sm ${cls}`}
                      onClick={() => !submitted && setAnswers({ ...answers, [i]: opt })}
                    >
                      {opt}
                      {submitted && opt === q.correctAnswer && <CheckCircle2 className="inline ml-2 h-3 w-3 text-green-500" />}
                      {submitted && opt === answers[i] && opt !== q.correctAnswer && <XCircle className="inline ml-2 h-3 w-3 text-red-500" />}
                    </button>
                  );
                })}
                {submitted && q.explanation && (
                  <p className="text-xs text-muted-foreground mt-2">{q.explanation}</p>
                )}
              </CardContent>
            </Card>
          ))}
          {!submitted ? (
            <Button onClick={() => setSubmitted(true)} disabled={Object.keys(answers).length < questions.length}>
              提交答案 Submit
            </Button>
          ) : (
            <div className="text-center space-y-2">
              <p className="text-lg font-bold">{correctCount}/{questions.length} 正确</p>
              <Button onClick={loadReading}>再来一篇 Next Article</Button>
            </div>
          )}
        </div>
      )}

      {!passage && !loading && (
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-muted-foreground">点击"获取文章"按钮开始阅读练习</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
