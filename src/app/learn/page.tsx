'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { SKILL_LABELS, type SkillType, type DailyTask } from '@/types';
import {
  BookOpen, PenTool, BookText, Pencil,
  Headphones, Mic, Globe2, CheckCircle2,
  Loader2, RefreshCw, Play,
} from 'lucide-react';

const SKILL_ICONS: Record<SkillType, typeof BookOpen> = {
  vocabulary: BookOpen,
  grammar: PenTool,
  reading: BookText,
  writing: Pencil,
  listening: Headphones,
  speaking: Mic,
  culture: Globe2,
};

interface LearnPageData {
  plan: {
    tasks: DailyTask[];
    summary: string;
  } | null;
  scores: Record<SkillType, number>;
}

export default function LearnPage() {
  const [data, setData] = useState<LearnPageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const res = await fetch('/api/dashboard');
      const dashboard = await res.json();

      if (!dashboard.hasAssessment) {
        setData({ plan: null, scores: dashboard.skills });
      } else {
        // Check if we have tasks for today
        const planRes = await fetch('/api/exercises');
        const planData = await planRes.json();
        setData({ plan: planData, scores: dashboard.skills });
        setTasks(planData.tasks || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function generatePlan() {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_learning_plan',
          data: { scores: data?.scores },
        }),
      });
      const plan = await res.json();

      if (plan.error) {
        setError(plan.error);
        return;
      }

      // Extract today's tasks from the plan
      const todayTasks: DailyTask[] = [];
      if (plan.weeklyPlans?.[0]?.dailyTasks?.[0]?.tasks) {
        for (const task of plan.weeklyPlans[0].dailyTasks[0].tasks) {
          todayTasks.push({
            id: Math.random().toString(36).substr(2, 9),
            skillType: task.skillType,
            title: task.title,
            titleCn: task.titleCn,
            description: task.description,
            exerciseType: task.exerciseType,
            estimatedMinutes: task.estimatedMinutes,
            completed: false,
          });
        }
      }
      setTasks(todayTasks);

      // Save tasks
      await fetch('/api/exercises', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tasks: todayTasks, summary: plan.summary }),
      });
    } catch (err) {
      console.error('Failed to generate plan:', err);
      setError('AI 服务连接失败，请确认 Claude CLI 可用');
    } finally {
      setGenerating(false);
    }
  }

  function toggleTask(id: string) {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  }

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!data?.scores || Object.values(data.scores).every((s) => s === 0)) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20">
        <h1 className="text-2xl font-bold mb-4">需要先完成水平测评</h1>
        <p className="text-muted-foreground mb-6">
          我们需要先了解你的英语水平，才能为你制定个性化的学习计划
        </p>
        <Link href="/assessment">
          <Button size="lg">开始测评 Start Assessment</Button>
        </Link>
      </div>
    );
  }

  const completedCount = tasks.filter((t) => t.completed).length;
  const totalMinutes = tasks.reduce((sum, t) => sum + t.estimatedMinutes, 0);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">今日学习</h1>
          <p className="text-muted-foreground">Today&apos;s Learning Tasks</p>
        </div>
        <Button variant="outline" onClick={generatePlan} disabled={generating}>
          {generating ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 h-4 w-4" />
          )}
          {tasks.length === 0 ? '生成学习计划' : '重新生成'}
        </Button>
      </div>

      {tasks.length > 0 && (
        <>
          {/* Progress overview */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium">
                  今日进度 {completedCount}/{tasks.length}
                </span>
                <span className="text-sm text-muted-foreground">
                  预计 {totalMinutes} 分钟
                </span>
              </div>
              <Progress value={(completedCount / tasks.length) * 100} />
            </CardContent>
          </Card>

          {/* Task list */}
          <div className="space-y-3">
            {tasks.map((task) => {
              const Icon = SKILL_ICONS[task.skillType] || BookOpen;
              return (
                <Card
                  key={task.id}
                  className={task.completed ? 'opacity-60' : ''}
                >
                  <CardContent className="flex items-center gap-4 p-4">
                    <button
                      onClick={() => toggleTask(task.id)}
                      className="shrink-0"
                    >
                      <CheckCircle2
                        className={`h-6 w-6 transition-colors ${
                          task.completed
                            ? 'text-green-500'
                            : 'text-muted-foreground/30 hover:text-green-400'
                        }`}
                      />
                    </button>
                    <div className="rounded-full bg-primary/10 p-2 shrink-0">
                      <Icon className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-medium ${
                            task.completed ? 'line-through' : ''
                          }`}
                        >
                          {task.titleCn || task.title}
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          {SKILL_LABELS[task.skillType].cn}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">
                        {task.description}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs text-muted-foreground">
                        {task.estimatedMinutes} min
                      </span>
                    </div>
                    {!task.completed && (
                      <Link
                        href={`/learn/${task.skillType}?type=${task.exerciseType}`}
                      >
                        <Button size="sm" variant="ghost">
                          <Play className="h-4 w-4" />
                        </Button>
                      </Link>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}

      {error && (
        <Card className="border-red-200">
          <CardContent className="text-center py-8">
            <p className="text-red-500 font-medium mb-2">生成失败</p>
            <p className="text-sm text-muted-foreground mb-4">{error}</p>
            <Button onClick={generatePlan}>重试 Retry</Button>
          </CardContent>
        </Card>
      )}

      {tasks.length === 0 && !generating && !error && (
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-muted-foreground mb-4">
              点击"生成学习计划"按钮，AI 将根据你的水平定制今日学习任务
            </p>
            <Button onClick={generatePlan}>
              生成学习计划 Generate Plan
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Quick access to modules */}
      <div>
        <h2 className="text-lg font-semibold mb-3">快捷练习 Quick Practice</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {(Object.entries(SKILL_LABELS) as [SkillType, { en: string; cn: string }][]).map(
            ([skill, label]) => {
              const Icon = SKILL_ICONS[skill];
              return (
                <Link key={skill} href={`/learn/${skill}`}>
                  <Card className="cursor-pointer hover:shadow-md transition-shadow">
                    <CardContent className="flex items-center gap-3 p-4">
                      <Icon className="h-5 w-5 text-primary" />
                      <div>
                        <span className="font-medium">{label.cn}</span>
                        <span className="ml-2 text-sm text-muted-foreground">
                          {label.en}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            }
          )}
        </div>
      </div>
    </div>
  );
}
