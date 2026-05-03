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
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Application: GATE_TRACKER

A GATE exam preparation app with game-based onboarding.

### Artifacts

- **gate-tracker** (react-vite, `/`) — Main frontend app
- **api-server** (Express, `/api`) — Backend REST API

### Features

1. **Scenario-Based Mind Analyzer** — 7 real-life study scenarios (onboarding game) with 4 choices each. Scores discipline, focus, and fear.
2. **Mindset Engine** — Classifies user into: `disciplined` (Iron Scholar), `avoider` (Overthinker), `distracted` (Wandering Mind)
3. **Dashboard** — Personalized study plan, streak counter, daily tasks (checkable), weekly hours progress
4. **Chat Interface** — AI coach responds to user thoughts, updates plan dynamically
5. **Study Tracker** — Log study hours by subject, view summaries and breakdowns

### Frontend Pages

- `/` — Onboarding game (scenario cards with framer-motion animations)
- `/dashboard` — Main hub with streak, tasks, plan
- `/tracker` — Study session logger + subject breakdown
- `/chat` — AI coach chat interface

### Backend Routes

- `GET /api/scenarios` — All 7 mind analyzer scenarios
- `GET/POST /api/mindset` — Get/analyze mindset from answers
- `GET /api/dashboard` — Full dashboard data
- `GET /api/tasks` — Today's tasks
- `PATCH /api/tasks/:taskId/complete` — Mark task done
- `GET/POST /api/chat/messages` — Chat history / send message
- `GET/POST /api/study-logs` — Study logs
- `GET /api/study-logs/summary` — Study summary stats

### Database Schema (PostgreSQL)

- `mindset_results` — userId (PK), mindsetType, disciplineScore, focusScore, fearScore, title, description, strengths[], improvements[]
- `tasks` — id, userId, subject, description, timeSlot, estimatedMinutes, completed, date
- `chat_messages` — id, userId, role, content, timestamp
- `study_logs` — id, userId, subject, hours, notes, date, loggedAt

### Notes

- userId stored in `localStorage` under key `gate_tracker_user_id` (via zustand store)
- orval.config.ts: removed `schemas` path to avoid duplicate TS type exports
- lib/api-zod/src/index.ts: exports only from `./generated/api` (not `./generated/types`)
