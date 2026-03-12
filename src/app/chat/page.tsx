'use client';

import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Send, Loader2, Mic, MicOff, Volume2,
  Coffee, Briefcase, Users, Phone,
  Stethoscope, ShoppingCart, GraduationCap,
} from 'lucide-react';
import type { ImmersionScenario, ChatMessage } from '@/types';

const SCENARIOS: ImmersionScenario[] = [
  {
    id: 'coffee',
    title: 'Coffee Shop',
    titleCn: '咖啡厅点单',
    description: 'Order your favorite drink at a coffee shop',
    descriptionCn: '在咖啡厅点你喜欢的饮品',
    aiRole: 'friendly barista',
    difficulty: 'A2',
    category: 'daily_life',
    systemPrompt: 'You are a friendly barista at a busy coffee shop in Seattle. Greet the customer warmly, take their order, suggest popular items, and make casual small talk. Use natural, casual American English.',
  },
  {
    id: 'interview',
    title: 'Job Interview',
    titleCn: '工作面试',
    description: 'Practice a professional job interview',
    descriptionCn: '练习专业的工作面试',
    aiRole: 'hiring manager',
    difficulty: 'B2',
    category: 'business',
    systemPrompt: 'You are a hiring manager at a tech company conducting a behavioral interview. Ask professional questions, probe for details, and give the candidate a realistic interview experience. Use professional but warm English.',
  },
  {
    id: 'party',
    title: 'House Party',
    titleCn: '朋友聚会',
    description: 'Chat with friends at a casual house party',
    descriptionCn: '在朋友家的聚会上聊天',
    aiRole: 'American friend',
    difficulty: 'B1',
    category: 'social',
    systemPrompt: 'You are an American friend at a casual house party. Chat about life, pop culture, weekend plans, food, and fun topics. Use casual, friendly English with slang and colloquialisms.',
  },
  {
    id: 'doctor',
    title: 'Doctor Visit',
    titleCn: '看医生',
    description: 'Describe symptoms and understand medical advice',
    descriptionCn: '描述症状，理解医嘱',
    aiRole: 'family doctor',
    difficulty: 'B1',
    category: 'daily_life',
    systemPrompt: 'You are a patient, friendly family doctor. Ask about symptoms, explain possible conditions in simple terms, give advice, and answer questions. Use clear, professional but accessible English.',
  },
  {
    id: 'shopping',
    title: 'Shopping & Returns',
    titleCn: '购物退换',
    description: 'Shop for items or handle a return/complaint',
    descriptionCn: '购物或处理退换货',
    aiRole: 'store clerk',
    difficulty: 'A2',
    category: 'daily_life',
    systemPrompt: 'You are a helpful store clerk at a department store. Help customers find items, discuss sizes/colors, handle returns or complaints politely. Use standard customer service English.',
  },
  {
    id: 'phone',
    title: 'Phone Call',
    titleCn: '打电话',
    description: 'Make a phone call to book or inquire',
    descriptionCn: '打电话预约或咨询',
    aiRole: 'receptionist',
    difficulty: 'B1',
    category: 'daily_life',
    systemPrompt: 'You are a receptionist answering a phone call. Help the caller with booking appointments, answering questions, or transferring calls. Use polite, clear phone English.',
  },
  {
    id: 'debate',
    title: 'Casual Debate',
    titleCn: '友好辩论',
    description: 'Discuss and debate a current topic',
    descriptionCn: '讨论和辩论一个热门话题',
    aiRole: 'debate partner',
    difficulty: 'C1',
    category: 'academic',
    systemPrompt: 'You are an intelligent, well-read friend who enjoys friendly debates. Pick a mildly controversial but safe topic and discuss it. Present counter-arguments, ask for evidence, and model how native speakers debate respectfully.',
  },
];

const SCENARIO_ICONS: Record<string, typeof Coffee> = {
  coffee: Coffee,
  interview: Briefcase,
  party: Users,
  doctor: Stethoscope,
  shopping: ShoppingCart,
  phone: Phone,
  debate: GraduationCap,
};

export default function ChatPage() {
  const [selectedScenario, setSelectedScenario] = useState<ImmersionScenario | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function startScenario(scenario: ImmersionScenario) {
    setSelectedScenario(scenario);
    setMessages([
      {
        role: 'system',
        content: `场景: ${scenario.titleCn} | Scenario: ${scenario.title}\n角色: ${scenario.aiRole}\n难度: ${scenario.difficulty}`,
        timestamp: new Date().toISOString(),
      },
    ]);
    // Send initial greeting
    sendToAI([], scenario, '(The customer/person just arrived. Start the conversation naturally.)');
  }

  async function sendToAI(
    currentMessages: ChatMessage[],
    scenario: ImmersionScenario,
    userMessage: string
  ) {
    setSending(true);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'chat',
          data: {
            messages: [
              { role: 'system', content: scenario.systemPrompt },
              ...currentMessages
                .filter((m) => m.role !== 'system')
                .map((m) => ({ role: m.role, content: m.content })),
              { role: 'user', content: userMessage },
            ],
            scenario: scenario.title,
          },
        }),
      });
      const data = await res.json();

      const aiMessage: ChatMessage = {
        role: 'assistant',
        content: data.message,
        feedback: data.feedback,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (err) {
      console.error('Chat error:', err);
    } finally {
      setSending(false);
    }
  }

  async function handleSend() {
    if (!input.trim() || !selectedScenario) return;

    const userMessage: ChatMessage = {
      role: 'user',
      content: input.trim(),
      timestamp: new Date().toISOString(),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');

    await sendToAI(newMessages, selectedScenario, input.trim());
  }

  function speakText(text: string) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.9;
    speechSynthesis.speak(utterance);
  }

  function toggleRecording() {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SR) {
      alert('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    const recognition = new SR();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      const text = event.results[0][0].transcript;
      setInput((prev: string) => prev + text);
      setIsRecording(false);
    };

    recognition.onerror = () => setIsRecording(false);
    recognition.onend = () => setIsRecording(false);

    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
  }

  // Scenario selection
  if (!selectedScenario) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold">AI 沉浸对话</h1>
          <p className="text-muted-foreground">
            Immersive Conversation Practice
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            选择一个场景，AI 将扮演相应角色与你进行真实英语对话。
            对话后会获得语法和表达反馈。
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {SCENARIOS.map((scenario) => {
            const Icon = SCENARIO_ICONS[scenario.id] || Coffee;
            return (
              <Card
                key={scenario.id}
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => startScenario(scenario)}
              >
                <CardContent className="flex items-start gap-4 p-6">
                  <div className="rounded-full bg-primary/10 p-3 shrink-0">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold">{scenario.titleCn}</h3>
                      <Badge variant="outline">{scenario.difficulty}</Badge>
                    </div>
                    <p className="text-sm font-medium text-primary">
                      {scenario.title}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {scenario.descriptionCn}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      AI 角色: {scenario.aiRole}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  // Chat interface
  return (
    <div className="max-w-3xl mx-auto flex flex-col h-[calc(100vh-8rem)]">
      {/* Chat header */}
      <div className="flex items-center justify-between pb-4 border-b">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold">
              {selectedScenario.titleCn}
            </h2>
            <Badge>{selectedScenario.difficulty}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            AI: {selectedScenario.aiRole}
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            setSelectedScenario(null);
            setMessages([]);
          }}
        >
          换个场景
        </Button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-4 space-y-4">
        {messages
          .filter((m) => m.role !== 'system')
          .map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  msg.role === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted'
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                {msg.role === 'assistant' && (
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={() => speakText(msg.content)}
                      className="text-xs opacity-60 hover:opacity-100 flex items-center gap-1"
                    >
                      <Volume2 className="h-3 w-3" /> 朗读
                    </button>
                  </div>
                )}
                {msg.feedback && (
                  <div className="mt-2 pt-2 border-t border-border/30 text-xs opacity-80">
                    <span className="font-medium">💡 反馈: </span>
                    {msg.feedback}
                  </div>
                )}
              </div>
            </div>
          ))}
        {sending && (
          <div className="flex justify-start">
            <div className="bg-muted rounded-2xl px-4 py-3">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t pt-4">
        <div className="flex gap-2">
          <Button
            variant={isRecording ? 'destructive' : 'outline'}
            size="icon"
            onClick={toggleRecording}
          >
            {isRecording ? (
              <MicOff className="h-4 w-4" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </Button>
          <input
            type="text"
            className="flex-1 px-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="Type in English... 用英语输入..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
            disabled={sending}
          />
          <Button onClick={handleSend} disabled={sending || !input.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground text-center">
          💡 可以用麦克风按钮进行语音输入 | Try voice input with the mic button
        </p>
      </div>
    </div>
  );
}
