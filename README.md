# Interviewer AI

Practice technical interviews with a role-based AI interviewer built with Next.js.

## Features

- Role-based interviews:
  - Frontend
  - Backend
  - DSA
  - ML
  - DevOps
  - Fullstack
  - System Design
- Real-time chat interview flow with hint support
- Strict scorecard evaluation via `/api/evaluate`:
  - Communication
  - Technical
  - Problem Solving
  - Feedback summary
- Difficulty progression (visible badge):
  - Starts at `Easy`
  - Moves to `Medium` after 2 good responses
  - Moves to `Hard` after 4 good responses
- Interview Mode timer:
  - Starts after AI interview response
  - `mm:ss` countdown
  - Warning at 30s: `⚠️ Only 30 seconds remaining!`
  - End notice: `⏰ Time's up!`
  - Sonner toast notifications
- Voice input (Web Speech API):
  - Mic toggle for speech-to-text
  - Animated recording wave indicator
  - Permission/error handling
- Chat history sidebar:
  - Session title from first user question
  - Timestamp
  - Load previous session
  - Delete session
  - LocalStorage persistence
- Saved questions (bookmarks):
  - Stores only AI question messages
  - Remove individual saved items
  - LocalStorage persistence
- Clean responsive UI with light/dark theme support and motion transitions

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS v4
- Framer Motion
- Sonner (toasts)
- Lucide icons

## Environment Variables

Copy `.env.example` to `.env.local` and set one provider key:

- `XAI_API_KEY` (xAI)
- `GROQ_API_KEY` (Groq)

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Available Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## API Routes

- `POST /api/chat`
  - Role-aware interview/hint responses
  - Difficulty-aware prompts
- `POST /api/evaluate`
  - Strict interview evaluation
  - Returns:

```json
{
  "communication": 0,
  "technical": 0,
  "problemSolving": 0,
  "feedback": ""
}
```
