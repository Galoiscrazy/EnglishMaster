'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Mic, MicOff, Volume2 } from 'lucide-react';

export default function SpeakingPage() {
  const [prompt, setPrompt] = useState('');
  const [referenceText, setReferenceText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [feedback, setFeedback] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [loadingPrompt, setLoadingPrompt] = useState(false);

  async function loadPrompt() {
    setLoadingPrompt(true);
    setFeedback(null);
    setSpokenText('');
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_assessment',
          data: { skillType: 'speaking', difficulty: 50, count: 1 },
        }),
      });
      const data = await res.json();
      const p = Array.isArray(data) ? data[0] : data;
      setPrompt(p.prompt || 'Describe your favorite place to relax.');
      setReferenceText(p.referenceText || '');
    } catch {
      setPrompt('Tell me about what you did last weekend. Try to use past tense correctly.');
    } finally {
      setLoadingPrompt(false);
    }
  }

  function speakText(text: string) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.85;
    speechSynthesis.speak(u);
  }

  function startRecording() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      alert('Speech recognition not supported. Please use Chrome or Edge.');
      return;
    }
    const recognition = new SR();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = false;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      let text = '';
      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0].transcript + ' ';
      }
      setSpokenText(text.trim());
    };
    recognition.onerror = () => setIsRecording(false);
    recognition.onend = () => setIsRecording(false);
    recognition.start();
    setIsRecording(true);
    setSpokenText('');
  }

  function stopRecording() {
    setIsRecording(false);
    // Recognition will auto-stop and deliver results
  }

  async function submitForEvaluation() {
    if (!spokenText.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'evaluate_speaking',
          data: {
            expectedText: referenceText || prompt,
            spokenText,
            level: 'B1',
          },
        }),
      });
      const data = await res.json();
      setFeedback(data);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">口语练习</h1>
          <p className="text-muted-foreground">Speaking Practice</p>
        </div>
        <Button onClick={loadPrompt} disabled={loadingPrompt} variant="outline">
          {loadingPrompt ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
          {prompt ? '换个话题' : '获取话题'}
        </Button>
      </div>

      {prompt && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">口语任务 Speaking Task</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-lg">{prompt}</p>
            {referenceText && (
              <div className="p-3 bg-muted rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-medium text-muted-foreground">参考文本:</span>
                  <Button variant="ghost" size="sm" onClick={() => speakText(referenceText)} className="h-6 px-2">
                    <Volume2 className="h-3 w-3" />
                  </Button>
                </div>
                <p className="text-sm italic">{referenceText}</p>
              </div>
            )}

            {/* Recording controls */}
            <div className="flex flex-col items-center gap-4 py-6">
              <Button
                size="lg"
                variant={isRecording ? 'destructive' : 'default'}
                className="h-20 w-20 rounded-full"
                onClick={isRecording ? stopRecording : startRecording}
              >
                {isRecording ? <MicOff className="h-8 w-8" /> : <Mic className="h-8 w-8" />}
              </Button>
              <p className="text-sm text-muted-foreground">
                {isRecording ? '正在录音...点击停止' : '点击开始录音'}
              </p>
            </div>

            {spokenText && (
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-xs font-medium mb-1">语音识别结果:</p>
                <p className="text-sm">{spokenText}</p>
              </div>
            )}

            {spokenText && !feedback && (
              <Button onClick={submitForEvaluation} disabled={loading} className="w-full">
                {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                提交评估 Evaluate
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {feedback && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              AI 评估
              <Badge>{feedback.overallScore as number}/100</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {feedback.criteria && (
              <div className="grid gap-2 grid-cols-5">
                {Object.entries(feedback.criteria as Record<string, number>).map(([k, v]) => (
                  <div key={k} className="text-center p-2 bg-muted rounded">
                    <p className="text-xs text-muted-foreground">{k}</p>
                    <p className="text-lg font-bold">{v}</p>
                  </div>
                ))}
              </div>
            )}
            <div className="p-3 bg-blue-50 rounded-lg text-sm">{feedback.feedback as string}</div>
            {feedback.nativeVersion && (
              <div className="p-3 bg-green-50 rounded-lg">
                <p className="text-xs font-medium mb-1">母语者会说:</p>
                <p className="text-sm">{feedback.nativeVersion as string}</p>
                <Button variant="ghost" size="sm" className="mt-1"
                  onClick={() => speakText(feedback.nativeVersion as string)}>
                  <Volume2 className="h-3 w-3 mr-1" /> 朗读
                </Button>
              </div>
            )}
            <Button onClick={loadPrompt} className="w-full">下一个话题 Next Topic</Button>
          </CardContent>
        </Card>
      )}

      {!prompt && !loadingPrompt && (
        <Card>
          <CardContent className="text-center py-12">
            <Mic className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">点击"获取话题"开始口语练习</p>
            <p className="text-xs text-muted-foreground mt-2">需要使用 Chrome 或 Edge 浏览器以支持语音识别</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
