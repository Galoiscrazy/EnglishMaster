'use client';

import { useEffect, useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { SKILL_LABELS, CEFR_RANGES, scoreToCEFR, type SkillType, type CEFRLevel } from '@/types';
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis,
  PolarRadiusAxis, ResponsiveContainer, LineChart,
  Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';
import { Target, TrendingUp, Calendar, Clock, Download, Upload, Loader2 } from 'lucide-react';

interface ProgressData {
  currentScores: Record<SkillType, number>;
  overallScore: number;
  overallLevel: CEFRLevel;
  history: Array<{
    skillType: string;
    score: number;
    cefrLevel: string;
    assessedAt: string;
  }>;
  dailyStats: Array<{
    date: string;
    exercises: number;
    minutes: number;
    averageScore: number;
  }>;
  streak: number;
  totalExercises: number;
  totalMinutes: number;
}

export default function ProgressPage() {
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleExport() {
    setBackupStatus('正在导出...');
    try {
      const res = await fetch('/api/backup');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `englishmaster-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupStatus('导出成功！文件已下载');
    } catch {
      setBackupStatus('导出失败');
    }
    setTimeout(() => setBackupStatus(null), 3000);
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupStatus('正在导入...');
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      json._importMode = 'replace';
      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(json),
      });
      const result = await res.json();
      if (result.success) {
        setBackupStatus(`导入成功！已恢复 ${result.collections} 个数据集合`);
        // Reload data
        window.location.reload();
      } else {
        setBackupStatus('导入失败: ' + (result.error || '未知错误'));
      }
    } catch {
      setBackupStatus('导入失败: 文件格式无效');
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
    setTimeout(() => setBackupStatus(null), 4000);
  }

  useEffect(() => {
    async function loadData() {
      try {
        const [dashRes, assessRes] = await Promise.all([
          fetch('/api/dashboard'),
          fetch('/api/assessment'),
        ]);
        const dashboard = await dashRes.json();
        const assessment = await assessRes.json();

        const overallScore = dashboard.overallScore || 0;

        // Build daily stats from progress data
        const dailyStats: ProgressData['dailyStats'] = [];

        setData({
          currentScores: dashboard.skills,
          overallScore,
          overallLevel: dashboard.overallLevel || 'A1',
          history: assessment.history || [],
          dailyStats,
          streak: dashboard.streak || 0,
          totalExercises: dashboard.todayExercises || 0,
          totalMinutes: dashboard.todayMinutes || 0,
        });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="animate-pulse text-4xl">📊</div>
      </div>
    );
  }

  if (!data) return null;

  // Prepare radar data
  const radarData = (Object.entries(SKILL_LABELS) as [SkillType, { en: string; cn: string }][]).map(
    ([skill, label]) => ({
      skill: label.cn,
      score: data.currentScores[skill] || 0,
      fullMark: 100,
    })
  );

  // Prepare history line chart data
  const historyByDate: Record<string, Record<string, number>> = {};
  for (const h of data.history) {
    const date = h.assessedAt.split('T')[0];
    if (!historyByDate[date]) historyByDate[date] = {};
    historyByDate[date][h.skillType] = h.score;
  }
  const lineData = Object.entries(historyByDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, scores]) => ({
      date: date.slice(5), // MM-DD
      ...scores,
    }));

  const targetLevel: CEFRLevel = 'C2';
  const targetScore = CEFR_RANGES[targetLevel].min;
  const progressToTarget = Math.min(100, (data.overallScore / targetScore) * 100);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">进度追踪</h1>
        <p className="text-muted-foreground">Progress Tracking & Analytics</p>
      </div>

      {/* Overview stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-6">
            <Target className="h-8 w-8 text-primary" />
            <div>
              <p className="text-sm text-muted-foreground">CEFR 等级</p>
              <p className="text-3xl font-bold">{data.overallLevel}</p>
              <p className="text-xs text-muted-foreground">
                {CEFR_RANGES[data.overallLevel]?.label}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-6">
            <TrendingUp className="h-8 w-8 text-green-500" />
            <div>
              <p className="text-sm text-muted-foreground">综合评分</p>
              <p className="text-3xl font-bold">{data.overallScore}</p>
              <p className="text-xs text-muted-foreground">/100</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-6">
            <Calendar className="h-8 w-8 text-orange-500" />
            <div>
              <p className="text-sm text-muted-foreground">连续天数</p>
              <p className="text-3xl font-bold">{data.streak}</p>
              <p className="text-xs text-muted-foreground">days streak</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-6">
            <Clock className="h-8 w-8 text-purple-500" />
            <div>
              <p className="text-sm text-muted-foreground">累计时间</p>
              <p className="text-3xl font-bold">{data.totalMinutes}</p>
              <p className="text-xs text-muted-foreground">分钟</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Target progress */}
      <Card>
        <CardHeader>
          <CardTitle>目标进度 Progress to C2</CardTitle>
          <CardDescription>
            当前: {data.overallLevel} ({data.overallScore}/100) → 目标: C2 (85+/100)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Progress value={progressToTarget} className="h-4" />
          <p className="mt-2 text-sm text-muted-foreground text-right">
            {Math.round(progressToTarget)}%
          </p>
        </CardContent>
      </Card>

      {/* Radar chart */}
      <Card>
        <CardHeader>
          <CardTitle>七维能力雷达图 Skill Radar</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="skill" tick={{ fontSize: 12 }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Radar
                  name="当前能力"
                  dataKey="score"
                  stroke="hsl(221.2, 83.2%, 53.3%)"
                  fill="hsl(221.2, 83.2%, 53.3%)"
                  fillOpacity={0.3}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Detailed skill scores */}
      <Card>
        <CardHeader>
          <CardTitle>各项技能详情 Skill Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {(Object.entries(SKILL_LABELS) as [SkillType, { en: string; cn: string }][]).map(
              ([skill, label]) => {
                const score = data.currentScores[skill] || 0;
                const level = scoreToCEFR(score);
                return (
                  <div key={skill} className="flex items-center gap-4">
                    <div className="w-24">
                      <span className="text-sm font-medium">{label.cn}</span>
                      <span className="ml-1 text-xs text-muted-foreground">{label.en}</span>
                    </div>
                    <div className="flex-1">
                      <Progress value={score} />
                    </div>
                    <div className="w-12 text-right text-sm font-bold">{score}</div>
                    <Badge variant={score >= 68 ? 'default' : score >= 34 ? 'secondary' : 'outline'}>
                      {level}
                    </Badge>
                  </div>
                );
              }
            )}
          </div>
        </CardContent>
      </Card>

      {/* History line chart */}
      {lineData.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle>历史趋势 Score History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={lineData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  {Object.keys(SKILL_LABELS).map((skill, i) => (
                    <Line
                      key={skill}
                      type="monotone"
                      dataKey={skill}
                      name={SKILL_LABELS[skill as SkillType].cn}
                      stroke={[
                        '#3b82f6', '#10b981', '#f59e0b',
                        '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4',
                      ][i]}
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Backup & Restore */}
      <Card>
        <CardHeader>
          <CardTitle>数据管理 Data Backup & Restore</CardTitle>
          <CardDescription>
            导出学习进度备份，或从备份文件恢复进度。备份文件保存为 JSON 格式。
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <Button onClick={handleExport} variant="outline" className="gap-2">
              <Download className="h-4 w-4" />
              导出备份 Export
            </Button>
            <Button
              onClick={() => fileInputRef.current?.click()}
              variant="outline"
              className="gap-2"
            >
              <Upload className="h-4 w-4" />
              导入备份 Import
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleImport}
            />
          </div>
          {backupStatus && (
            <div className="flex items-center gap-2 text-sm p-3 bg-muted rounded-lg">
              {backupStatus.includes('正在') && <Loader2 className="h-4 w-4 animate-spin" />}
              {backupStatus}
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            备份包含：技能评分、练习记录、每日进度、学习连续天数、聊天记录、词汇卡片、文化笔记等所有学习数据。
            导入将覆盖当前数据，请谨慎操作。
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
