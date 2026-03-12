'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Send } from 'lucide-react';

export default function WritingPage() {
  const [prompt, setPrompt] = useState('');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingPrompt, setLoadingPrompt] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [feedback, setFeedback] = useState<any>(null);

  async function generatePrompt() {
    setLoadingPrompt(true);
    setFeedback(null);
    setText('');
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_assessment',
          data: { skillType: 'writing', difficulty: 50, count: 1 },
        }),
      });
      const data = await res.json();
      const p = Array.isArray(data) ? data[0] : data;
      setPrompt(p.prompt || p.question || 'Write about your favorite hobby and why you enjoy it.');
    } catch {
      setPrompt('Write a short paragraph about what makes a good friend. Include examples from your own life.');
    } finally {
      setLoadingPrompt(false);
    }
  }

  async function submitWriting() {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'evaluate_writing',
          data: { prompt, text, level: 'B1' },
        }),
      });
      const data = await res.json();
      setFeedback(data);

      // Record result
      fetch('/api/exercises', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exerciseResult: {
            skillType: 'writing',
            exerciseType: 'writing',
            userAnswer: text,
            score: data.overallScore || 50,
            aiFeedback: data.feedback,
            timeSpent: 300,
          },
        }),
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">写作练习</h1>
          <p className="text-muted-foreground">Writing Practice with AI Feedback</p>
        </div>
        <Button onClick={generatePrompt} disabled={loadingPrompt} variant="outline">
          {loadingPrompt ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
          {prompt ? '换个话题' : '获取写作题目'}
        </Button>
      </div>

      {prompt && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">写作题目 Writing Prompt</CardTitle>
            <CardDescription className="text-base text-foreground mt-2">
              {prompt}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <textarea
              className="w-full h-48 p-4 border rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="Start writing in English here..."
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                {text.split(/\s+/).filter(Boolean).length} words
              </span>
              <Button onClick={submitWriting} disabled={loading || text.trim().length < 20}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                提交评估 Submit
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {feedback && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              AI 评估结果
              <Badge>{feedback.overallScore as number}/100</Badge>
              {feedback.cefrLevel && <Badge variant="secondary">{feedback.cefrLevel as string}</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Criteria scores */}
            {feedback.criteria && (
              <div className="grid gap-2 md:grid-cols-5">
                {Object.entries(feedback.criteria as Record<string, number>).map(([key, val]) => (
                  <div key={key} className="text-center p-2 bg-muted rounded-lg">
                    <p className="text-xs text-muted-foreground">{key}</p>
                    <p className="text-lg font-bold">{val}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Feedback */}
            <div className="p-4 bg-blue-50 rounded-lg">
              <h4 className="font-semibold mb-2">详细反馈</h4>
              <p className="text-sm whitespace-pre-wrap">{feedback.feedback as string}</p>
            </div>

            {/* Corrections */}
            {(feedback.corrections as Array<Record<string, string>>)?.length > 0 && (
              <div className="p-4 bg-red-50 rounded-lg">
                <h4 className="font-semibold mb-2">修改建议</h4>
                {(feedback.corrections as Array<Record<string, string>>).map((c, i) => (
                  <div key={i} className="text-sm mb-2">
                    <span className="text-red-500 line-through">{c.original}</span>
                    {' → '}
                    <span className="text-green-600 font-medium">{c.corrected}</span>
                    <p className="text-xs text-muted-foreground ml-4">{c.explanation}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Native alternatives */}
            {(feedback.nativeAlternatives as string[])?.length > 0 && (
              <div className="p-4 bg-green-50 rounded-lg">
                <h4 className="font-semibold mb-2">母语者会怎么写</h4>
                {(feedback.nativeAlternatives as string[]).map((alt, i) => (
                  <p key={i} className="text-sm mb-1">• {alt}</p>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {!prompt && !loadingPrompt && (
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-muted-foreground">
              点击"获取写作题目"按钮开始练习
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
