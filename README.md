# EnglishMaster 英语大师

A full-stack English learning web app for Chinese learners.

## Tech Stack

- **Frontend**: Next.js 14 + TypeScript + Tailwind CSS + shadcn/ui
- **AI**: Claude CLI (`claude -p`) for content generation
- **Database**: File-based JSON storage

## Features

- 7-dimension proficiency assessment (vocabulary, grammar, reading, writing, listening, speaking, culture)
- Adaptive difficulty system
- Daily learning modules
- Culture immersion & Chinglish detector
- Scenario-based conversations with voice input
- AI-generated 4-week learning plans
- Progress tracking with data backup/restore

## Getting Started

```bash
npm install
npm run dev -- --port 2626
```

Or double-click `英语大师 EnglishMaster.bat` to launch.

## Requirements

- Node.js 18+
- [Claude CLI](https://docs.anthropic.com/en/docs/claude-code) installed and authenticated
