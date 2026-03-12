# EnglishMaster - 英语大师

## 项目概述
面向中国英语学习者的全栈 Web 学习应用，基于 Next.js 14 + TypeScript + Tailwind CSS + shadcn/ui。
AI 功能通过本地 Claude CLI (`claude -p`) 实现，使用 stdin 管道传递 prompt。

## 开发环境
- **Node 路径**: `C:\Programs\Tools\NodeJs\node.exe`（非标准路径）
- **端口**: 2626（26个英文字母 × 2）
- **启动方式**: 运行 `英语大师 EnglishMaster.bat` 或 `node node_modules/next/dist/bin/next dev --port 2626`
- **launch.json**: `.claude/launch.json` 配置了 dev server

## 关键架构

### AI 调用链路
`前端页面` → `POST /api/ai` → `askClaudeJSON()` (src/lib/claude.ts) → `claude -p` CLI

### claude.ts 核心要点
- 使用 `spawn('claude', ['-p'], { shell: true })` — Windows 上 `.cmd` 文件必须 `shell: true`
- 通过 `child.stdin.write(prompt)` 传递 prompt，避免命令行转义问题
- 必须清理 `CLAUDE*` 环境变量（防止嵌套会话检测），但**保留** `CLAUDE_CODE_GIT_BASH_PATH`
- 超时 180 秒
- `askClaudeJSON` 含 3 次重试机制 + 4 种渐进式 JSON 修复策略（原文→去尾逗号→修复引号→组合修复）
- `repairUnescapedQuotes()` 处理 AI 在字符串值中生成未转义双引号的情况

### 数据存储
- 文件型 JSON 数据库: `src/db/index.ts`，数据保存在 `data/` 目录
- 10 个集合: skill_scores, exercise_records, daily_progress, streaks, chat_history, vocabulary_cards, culture_notes, idioms, daily_tasks, learning_plans
- 导出/导入: `GET/POST /api/backup`

### 评测系统 (assessment)
- 7 个维度: vocabulary, grammar, reading, writing, listening, speaking, culture
- 自适应难度：答对 +8，答错 -5
- `isAnswerCorrect()` 同时支持字母格式 ("B") 和全文格式 ("goes") 的 correctAnswer
- AI 生成失败时有自动重试 + 备用题库（词汇/语法/文化）
- AI prompt 要求 correctAnswer 必须是选项全文而非字母

### 学习模块
- 每日学习: vocabulary, grammar, reading, writing, listening, speaking
- 文化浸润: 8 个话题 + 中式英语检测器
- 情景对话: 7 个场景，含语音输入
- 学习计划: AI 生成 4 周计划

## 已知问题与注意事项
1. **JSON 解析**: AI 生成的 JSON 最易出错的是语法题（含引号的例句），prompt 中已强调用单引号
2. **--model 参数**: 曾尝试加 `--model` 指定快/慢模型，导致全部模块失败，已移除。不要再尝试
3. **响应速度**: 目前使用默认模型，复杂生成（阅读理解、学习计划）可能需要 30-60 秒
4. **中文路径**: 项目路径含中文 `学英语`，VBS 和部分 cmd 命令可能出问题，BAT 启动方式最稳定
5. **答案匹配**: AI 可能返回字母或全文作为 correctAnswer，前端已兼容处理
6. **环境变量**: 在 Claude Code 内部运行时，必须清除嵌套会话相关 env，但保留 GIT_BASH_PATH

## 文件结构
```
src/
├── app/
│   ├── api/
│   │   ├── ai/route.ts          # AI 统一入口（所有 AI 功能的 prompt 模板）
│   │   ├── assessment/route.ts   # 评测分数保存
│   │   ├── backup/route.ts       # 数据导出/导入
│   │   └── exercises/route.ts    # 每日练习记录
│   ├── assessment/page.tsx       # 水平测评（含备用题库）
│   ├── chat/page.tsx             # 情景对话
│   ├── learn/
│   │   ├── page.tsx              # 学习计划主页
│   │   ├── vocabulary/page.tsx
│   │   ├── grammar/page.tsx
│   │   ├── reading/page.tsx
│   │   ├── writing/page.tsx
│   │   ├── listening/page.tsx
│   │   ├── speaking/page.tsx
│   │   └── culture/page.tsx      # 文化浸润
│   └── progress/page.tsx         # 进度追踪 + 数据备份
├── components/ui/                # shadcn/ui 组件
├── db/index.ts                   # JSON 文件数据库
├── lib/claude.ts                 # Claude CLI 调用封装（核心）
└── types/index.ts                # 类型定义
```
