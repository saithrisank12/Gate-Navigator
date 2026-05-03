# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run typecheck:libs` — rebuild shared libs (run after codegen or lib changes)
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

**IMPORTANT**: After every `codegen` run:
1. Run `pnpm run typecheck:libs` to rebuild dist
2. Overwrite `lib/api-zod/src/index.ts` with just `export * from "./generated/api";`

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Application: GATE_TRACKER

A GATE CSE exam prep app with game-based onboarding, personalized dashboard, AI coaching, and Deep Focus learning mode.

### Artifacts

- **gate-tracker** (react-vite, `/`) — Main frontend app
- **api-server** (Express, `/api`) — Backend REST API

### Frontend Pages

- `/` — Onboarding: 3-step animated game (landing → scenario game → mindset result reveal)
- `/dashboard` — Command Center: stat cards, LeetCode-style streak calendar, task checklist, study plan
- `/roadmap` — Mastery Roadmap: collapsible subjects with topic timeline, weightage bar chart
- `/dnd` — Deep Focus Zone: topic picker grid
- `/dnd/:topicId` — DND Session: split-pane (resources left, AI guide chat right) + Combat Quiz overlay
- `/tracker` — Study Tracker: session logger + subject breakdown
- `/chat` — Tactical AI Coach: chat interface with typing indicators

### Backend Routes

- `GET /api/scenarios` — 7 mind analyzer scenarios
- `GET/POST /api/mindset` — Get/analyze mindset from answers
- `GET /api/dashboard` — Full dashboard data
- `GET /api/tasks` — Today's tasks
- `PATCH /api/tasks/:taskId/complete` — Mark task done
- `GET/POST /api/chat/messages` — Chat history / send message
- `GET/POST /api/study-logs` — Study logs
- `GET /api/study-logs/summary` — Study summary stats
- `GET /api/roadmap` — GATE CSE subject roadmap with topics
- `GET /api/streak/calendar` — Streak calendar (365 flat days array)
- `GET /api/dnd/topics` — All DND focus topics
- `GET /api/dnd/resources` — Resources for a topic (`?topicId=`)
- `GET /api/dnd/chat` — DND chat history (`?userId=&sessionId=`)
- `POST /api/dnd/chat` — Send DND message, get AI response + suggestQuiz flag
- `POST /api/dnd/quiz` — Generate MCQ/MSQ quiz for a topic
- `POST /api/dnd/quiz/submit` — Submit answers, get score + explanations

### Database Schema (PostgreSQL)

- `mindset_results` — userId (PK), mindsetType, disciplineScore, focusScore, fearScore, title, description, strengths[], improvements[]
- `tasks` — id, userId, subject, description, timeSlot, estimatedMinutes, completed, date
- `chat_messages` — id, userId (also used as `${userId}::dnd::${sessionId}` for DND), role, content, timestamp
- `study_logs` — id, userId, subject, hours, notes, date, loggedAt

### Design System

- Background: `#080b14` deep space dark
- Primary: indigo `239 84% 67%`
- Accent: electric cyan `187 96% 43%`
- Fonts: Inter (body), JetBrains Mono (code/numbers)
- `.glow` utility: `box-shadow: 0 0 20px hsl(var(--primary) / 0.3)`
- Floating particle orb animations on body background

### Important Notes

- userId stored in `localStorage` under key `gate_tracker_user_id` (via zustand store at `lib/store.ts`)
- DND sessionId stored in `localStorage` under key `dnd_session_${topicId}` per topic
- All query hooks need explicit `queryKey` passed in options
- Streak calendar returns `{ days: StreakDay[], currentStreak, longestStreak, totalActiveDays }` — chunk `days` into 7-day weeks for grid rendering
- `suggestQuiz` comes from `POST /api/dnd/chat` response, not GET
- Quiz options are plain strings (not objects); use array index as answer key
- orval.config.ts: removed `schemas` path to avoid duplicate TS type exports
- lib/api-zod/src/index.ts: exports only from `./generated/api`
- After lib changes always run `pnpm run typecheck:libs` before `pnpm run typecheck`
