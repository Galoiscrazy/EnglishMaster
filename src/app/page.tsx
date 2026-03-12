'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { SKILL_LABELS, CEFR_RANGES, type SkillType, type CEFRLevel } from '@/types';
import {
  ClipboardCheck,
  BookOpen,
  Globe2,
  MessageCircle,
  TrendingUp,
  Flame,
  Target,
  Zap,
} from 'lucide-react';

interface DashboardData {
  hasAssessment: boolean;
  overallLevel: CEFRLevel | null;
  overallScore: number;
  skills: Record<SkillType, number>;
  streak: number;
  todayMinutes: number;
  todayExercises: number;
  recentImprovement: number;
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard')
      .then((r) => r.json())
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mb-4 text-4xl animate-pulse">🎓</div>
          <p className="text-muted-foreground">加载中...</p>
        </div>
      </div>
    );
  }

  // Show welcome screen if no assessment done yet
  if (!data?.hasAssessment) {
    return <WelcomeScreen />;
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">欢迎回来！Welcome back!</h1>
        <p className="text-muted-foreground mt-1">
          继续你的英语学习之旅 | Continue your English learning journey
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="rounded-full bg-primary/10 p-3">
              <Target className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">当前等级</p>
              <p className="text-2xl font-bold">{data.overallLevel}</p>
              <p className="text-xs text-muted-foreground">
                {data.overallLevel ? CEFR_RANGES[data.overallLevel].label : ''}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="rounded-full bg-orange-100 p-3">
              <Flame className="h-6 w-6 text-orange-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">连续学习</p>
              <p className="text-2xl font-bold">{data.streak} 天</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="rounded-full bg-green-100 p-3">
              <Zap className="h-6 w-6 text-green-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">今日练习</p>
              <p className="text-2xl font-bold">{data.todayExercises} 题</p>
              <p className="text-xs text-muted-foreground">{data.todayMinutes} 分钟</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="rounded-full bg-blue-100 p-3">
              <TrendingUp className="h-6 w-6 text-blue-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">综合分数</p>
              <p className="text-2xl font-bold">{data.overallScore}</p>
              <p className="text-xs text-green-600">
                {data.recentImprovement > 0 ? `+${data.recentImprovement}` : ''}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Skills Overview */}
      <Card>
        <CardHeader>
          <CardTitle>能力概览 Skill Overview</CardTitle>
          <CardDescription>七维能力评分 (0-100)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {(Object.entries(SKILL_LABELS) as [SkillType, { en: string; cn: string }][]).map(
              ([skill, label]) => (
                <div key={skill} className="flex items-center gap-4">
                  <div className="w-24 text-sm">
                    <span className="font-medium">{label.cn}</span>
                    <span className="ml-1 text-xs text-muted-foreground">{label.en}</span>
                  </div>
                  <div className="flex-1">
                    <Progress value={data.skills[skill] || 0} />
                  </div>
                  <div className="w-12 text-right text-sm font-medium">
                    {data.skills[skill] || 0}
                  </div>
                </div>
              )
            )}
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-3">
        <Link href="/learn">
          <Card className="cursor-pointer transition-shadow hover:shadow-md">
            <CardContent className="flex items-center gap-4 p-6">
              <BookOpen className="h-8 w-8 text-primary" />
              <div>
                <h3 className="font-semibold">继续学习</h3>
                <p className="text-sm text-muted-foreground">完成今日学习任务</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/learn/culture">
          <Card className="cursor-pointer transition-shadow hover:shadow-md">
            <CardContent className="flex items-center gap-4 p-6">
              <Globe2 className="h-8 w-8 text-orange-500" />
              <div>
                <h3 className="font-semibold">文化浸润</h3>
                <p className="text-sm text-muted-foreground">了解英语文化与思维方式</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/chat">
          <Card className="cursor-pointer transition-shadow hover:shadow-md">
            <CardContent className="flex items-center gap-4 p-6">
              <MessageCircle className="h-8 w-8 text-green-500" />
              <div>
                <h3 className="font-semibold">AI 对话</h3>
                <p className="text-sm text-muted-foreground">沉浸式场景练习</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}

function WelcomeScreen() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="max-w-2xl text-center">
        <div className="mb-6 text-6xl">🎓</div>
        <h1 className="mb-4 text-4xl font-bold">
          欢迎来到 <span className="text-primary">EnglishMaster</span>
        </h1>
        <p className="mb-2 text-xl text-muted-foreground">
          你的英语学习与文化浸润之旅从这里开始
        </p>
        <p className="mb-8 text-muted-foreground">
          Your journey to thinking, speaking, and living in English starts here
        </p>

        <div className="mb-8 grid gap-4 text-left md:grid-cols-3">
          <Card>
            <CardContent className="p-4">
              <div className="mb-2 text-2xl">📊</div>
              <h3 className="font-semibold">智能评估</h3>
              <p className="text-sm text-muted-foreground">
                七维度全面评估你的英语水平
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="mb-2 text-2xl">🌍</div>
              <h3 className="font-semibold">文化浸润</h3>
              <p className="text-sm text-muted-foreground">
                不只学语言，更学文化和思维方式
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="mb-2 text-2xl">🤖</div>
              <h3 className="font-semibold">AI 驱动</h3>
              <p className="text-sm text-muted-foreground">
                个性化反馈与情景对话练习
              </p>
            </CardContent>
          </Card>
        </div>

        <Link href="/assessment">
          <Button size="lg" className="text-lg px-8 py-6">
            <ClipboardCheck className="mr-2 h-5 w-5" />
            开始水平测评 Start Assessment
          </Button>
        </Link>
        <p className="mt-4 text-sm text-muted-foreground">
          测评大约需要 20-30 分钟，我们会评估你的词汇、语法、阅读、写作、听力、口语和文化理解能力
        </p>
      </div>
    </div>
  );
}
