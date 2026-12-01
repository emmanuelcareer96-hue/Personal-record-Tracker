# Personal Records Tracker

> A production-quality, responsive web application for logging personal records throughout the day (Tasks, Habits, Time, Money, and Journal) with automated, strictly idempotent daily, weekly, and monthly rollups, trend charts, email digests, and multi-tenant Row Level Security.

[![Next.js 15](https://img.shields.io/badge/Next.js-15_(App_Router)-black.svg)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict_Mode-blue.svg)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-Responsive_%26_Clean-38bdf8.svg)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%26_RLS-3ecf8e.svg)](https://supabase.com/)
[![Vitest](https://img.shields.io/badge/Vitest-50_Passed-green.svg)](https://vitest.dev/)
[![Playwright](https://img.shields.io/badge/Playwright-12_Passed-orange.svg)](https://playwright.dev/)

---

## Table of Contents
1. [Core Features](#core-features)
2. [Tech Stack & Architecture](#tech-stack--architecture)
3. [Database Schema & Migrations](#database-schema--migrations)
4. [Environment Variables](#environment-variables)
5. [Local Development Setup](#local-development-setup)
6. [Scheduled Rollup Engine & Cron Jobs](#scheduled-rollup-engine--cron-jobs)
7. [Email Digest Engine (Resend)](#email-digest-engine-resend)
8. [Automated Recurring Entries](#automated-recurring-entries)
9. [Deployment Guide (Vercel + Supabase)](#deployment-guide-vercel--supabase)
10. [Running the Test Suites](#running-the-test-suites)
11. [Troubleshooting Guide](#troubleshooting-guide)

---

## Core Features

- **Sub-5-Second Quick-Add (`Q` Hotkey)**: Keyboard-friendly entry form supporting all 5 record types with tab switching, category color badges, instant submission, and local session draft preservation on network failures.
- **5 Configurable Record Types**:
  1. **Task**: Title, priority (`low`/`medium`/`high`), due date, status (`todo`/`doing`/`done`).
  2. **Habit**: Name, target daily/weekly, completion tracking, streak counters.
  3. **Time Log**: Activity name, category, duration in minutes.
  4. **Money**: Transaction type (`income`/`expense`), amount, currency, category, notes.
  5. **Journal / Notes**: Free-form text entry with optional 1–5 mood score.
- **Daily View (`/today`)**: Date navigation (prev/next/today), day summary banner with KPIs, segmented timeline, inline status toggles, and edit/delete with soft-delete audit trail (`deleted_at`).
- **Weekly View (`/week`)**: Monday–Sunday summary, week-over-week (WoW) comparison badges, task completion %, habit rate, category distribution bars, and net financial balance.
- **Monthly View (`/month`)**: Monthly KPIs, month-over-month (MoM) trend badges, and a **7-column calendar activity heatmap** with 5 productivity intensity tiers.
- **Category Management (`/settings`)**: Users can create, rename, recolor, and soft-archive custom categories without code changes or breaking historical data.
- **CSV Data Export (`/export`)**: Date-range filtered CSV stream download with presets (*This Week*, *This Month*, *Last Month*, *All Time*) and UTF-8 BOM encoding for Microsoft Excel compatibility.
- **Automated Recurring Entries**: Configurable rules for daily habits, weekly routines, or monthly bills, automatically instantiated by the background scheduler.
- **Email Digests via Resend**: Beautiful, responsive weekly (Monday morning) and monthly (1st of month) HTML performance digests.
- **Mobile-First Responsive Layout**: Completely audited and optimized for 375px mobile viewports (iPhone SE) with bottom navigation and zero horizontal overflow.
- **Strict Row Level Security (RLS)**: Enforced at the PostgreSQL level—proven by automated SQL isolation tests.

---

## Tech Stack & Architecture

```mermaid
flowchart TD
    subgraph Client["Browser (Mobile & Desktop)"]
        UI[Next.js 15 App Router]
        QA[Sub-5s Quick-Add Modal]
        Heatmap[Monthly Activity Heatmap]
        Table[Searchable Records Table]
    end

    subgraph Server["Next.js Server / Edge Runtime"]
        Middleware[Auth Middleware / Session Refresher]
        API_Records["/api/records CRUD"]
        API_Rollups["/api/rollups & Recompute"]
        API_Cron["/api/cron/rollups & digest"]
        CSV_Engine["/api/export/csv Streamer"]
        ZodValidator[Zod Input Validation]
    end

    subgraph Background["Scheduled Workers"]
        RollupEngine[Hybrid Rollup Engine]
        RecurringEngine[Recurring Entries Engine]
        DigestService[Resend Email Service]
    end

    subgraph Database["Supabase PostgreSQL"]
        Auth[auth.users]
        Profiles[public.profiles]
        Categories[public.categories]
        Records[public.records]
        Summaries[public.summaries]
        RecurringRules[public.recurring_rules]
        RLS[Row Level Security: auth.uid = user_id]
        Triggers[Updated_at & New User Triggers]
    end

    UI --> Middleware
    Middleware --> Server
    Server --> ZodValidator
    ZodValidator --> Database
    Database -. RLS Isolation .-> Records
    Background --> RollupEngine
    RollupEngine --> Summaries
    Background --> DigestService
```

- **Frontend**: Next.js 15 (React 18.3, App Router, Server Actions, Server Components).
- **Styling**: Tailwind CSS, `lucide-react` icons, accessible contrast palette.
- **Backend**: Next.js Route Handlers + Supabase PostgreSQL (`@supabase/ssr` and `@supabase/supabase-js`).
- **Validation**: Zod (strict server-side schemas for all writes and params).
- **Email**: Resend API (HTML email digest engine with local simulation fallback).
- **Testing**: Vitest (50 unit tests across 7 suites) + Playwright (12 E2E desktop & mobile smoke tests).

---

## Database Schema & Migrations

All migrations are versioned SQL scripts located in [`supabase/migrations/`](./supabase/migrations/):

| Migration File | Description |
| :--- | :--- |
| `20261106000001_create_base_schema.sql` | Core tables (`profiles`, `categories`, `records`, `summaries`, `goals`, `recurring_rules`), check constraints, composite indexes, and `handle_new_user` trigger. |
| `20261106000002_create_rls_policies.sql` | Row Level Security policies on every table with strict isolation `auth.uid() = user_id`. |
| `20261106000003_create_rollup_functions.sql` | PostgreSQL PL/pgSQL stored procedures `compute_user_rollups` and `compute_all_active_rollups` with atomic conflict upsert. |
| `20261106000004_create_cron_jobs.sql` | Automated `pg_cron` schedule executing nightly rollups at `00:05 UTC`. |

### Database Entities
- **`profiles`**: Tied to `auth.users(id)`. Stores `timezone`, `week_start_day` (0=Sun, 1=Mon), `currency`, and digest opt-in flags.
- **`categories`**: User-scoped categories with `type`, `name`, `color` hex swatch, and `is_archived` status.
- **`records`**: Audit-tracked activity logs with `type`, `occurred_at`, `numeric_value`, `unit`, `status`, `payload` (JSONB), and `deleted_at` (soft deletion).
- **`summaries`**: Pre-aggregated rollups with unique constraint `(user_id, period_type, period_start)` ensuring strict idempotency.
- **`recurring_rules`**: Automated rules (`daily`, `weekly`, `monthly`) with template payloads and `next_due_at` timestamps.

---

## Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
| :--- | :---: | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | **Yes** | Your Supabase project URL (`https://xyz.supabase.co`). |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Yes** | Supabase anonymous public key (safe for client-side). |
| `SUPABASE_SERVICE_ROLE_KEY` | **Yes** | Server-only administrative key used by background engines and cron endpoints. **Never expose to the client.** |
| `CRON_SECRET` | **Yes** | Secret token required to trigger `/api/cron/rollups` and `/api/cron/digest`. |
| `RESEND_API_KEY` | Optional | Resend API key (`re_...`). If omitted or set to dummy, the app runs in email simulation mode. |
| `RESEND_FROM_EMAIL` | Optional | Verified sender address (e.g. `Personal Records <digest@yourdomain.com>`). |
| `OWNER_EMAIL` | Optional | Owner email used by `scripts/promote-owner.ts` to grant permanent `owner` role (never hardcode passwords). |
| `TELEGRAM_BOT_TOKEN` | Optional | Telegram Bot token for +60m remote escalation alerts (simulation fallback if unset). |
| `TELEGRAM_CHAT_ID` | Optional | Default Telegram chat ID for escalation notifications. |
| `NEXT_PUBLIC_APP_URL` | **Yes** | Root URL of the app (e.g. `http://localhost:3030` locally or `https://your-app.vercel.app`). |

---

## Local Development Setup

### 1. Prerequisites
- **Node.js**: v18.18.0 or v20.x LTS.
- **npm**: v9.x or v10.x.
- A free Supabase account ([supabase.com](https://supabase.com)).

### 2. Installation
```bash
git clone <your-repo-url> personal-records-tracker
cd personal-records-tracker
npm install
```

### 3. Apply Migrations & Seed Sample Data
In your Supabase project's **SQL Editor**, run the migration files in numerical order:
1. `supabase/migrations/20261106000001_create_base_schema.sql`
2. `supabase/migrations/20261106000002_create_rls_policies.sql`
3. `supabase/migrations/20261106000003_create_rollup_functions.sql`
4. `supabase/migrations/20261106000004_create_cron_jobs.sql` (if `pg_cron` extension is enabled)

*(Optional)* Run `supabase/seed.sql` to populate 60 days of realistic sample records and precomputed summaries.

### 4. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Scheduled Rollup Engine & Cron Jobs

The tracker uses a **Hybrid Rollup Engine** designed for maximum speed, strict idempotency, and high resilience:

1. **PostgreSQL PL/pgSQL Stored Procedure** (`compute_user_rollups`): Computes daily, weekly, and monthly metrics inside the database engine and executes an atomic `INSERT ... ON CONFLICT (user_id, period_type, period_start) DO UPDATE`.
2. **TypeScript Aggregator Mirror** (`src/lib/rollups/`): Mirrors the exact aggregation logic in TypeScript with full timezone offset math (`date-fns-tz`) for on-demand recomputations and automated testing.
3. **Reactive Recomputation**: Editing or soft-deleting any historical record immediately triggers `recomputeAllRollupsForDate(...)`, keeping daily, weekly, and monthly summaries accurate without data drift.

### Invoking Cron Jobs
- **Rollups**: `GET / POST /api/cron/rollups` with header `Authorization: Bearer <CRON_SECRET>`.
- **Email Digest**: `GET / POST /api/cron/digest?period=week` (or `?period=month`) with header `Authorization: Bearer <CRON_SECRET>`.

---

## Email Digest Engine (Resend)

- Configured in [`src/lib/email/resend.ts`](./src/lib/email/resend.ts) and [`src/lib/email/templates/digest.ts`](./src/lib/email/templates/digest.ts).
- Users can enable weekly or monthly digests under `/settings`.
- **Instant Test Feature**: In `/settings`, click **Test Weekly** or **Test Monthly** to send an instant digest preview to your email address (or inspect the simulated payload in your terminal console if `RESEND_API_KEY` is not configured).

---

## Automated Recurring Entries

- Managed under `/settings` via the **Recurring Entries** section.
- Supports **Daily**, **Weekly**, and **Monthly** frequencies across all record types.
- Background engine [`src/lib/recurring/engine.ts`](./src/lib/recurring/engine.ts) queries active rules where `next_due_at <= now()`, generates the concrete record, advances `next_due_at` safely across calendar months and years, and recalculates affected rollups.
- Click **Run Due Rules** anytime in the UI to trigger manual instantiation on demand.

---

## Deployment Guide (Vercel + Supabase)

### Step 1: Prepare Supabase
1. Create a new project at [supabase.com](https://supabase.com).
2. Go to **Project Settings** > **API** and copy:
   - Project URL
   - `anon` `public` API key
   - `service_role` secret API key
3. Open the **SQL Editor** and execute the 4 migration scripts in [`supabase/migrations/`](./supabase/migrations/).
4. Under **Authentication** > **URL Configuration**, set the Site URL to your production domain (e.g. `https://your-records.vercel.app`) and add `https://your-records.vercel.app/api/auth/callback` to the redirect URLs.

### Step 2: Deploy to Vercel
1. Push your repository to GitHub / GitLab.
2. In the [Vercel Dashboard](https://vercel.com), click **Add New Project** and import the repository.
3. In **Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase Anon Key
   - `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase Service Role Key
   - `CRON_SECRET`: A generated 32-character random string (e.g. `openssl rand -hex 32`)
   - `RESEND_API_KEY`: Your API key from [resend.com](https://resend.com)
   - `RESEND_FROM_EMAIL`: Verified sender email (e.g. `digest@yourdomain.com`)
   - `NEXT_PUBLIC_APP_URL`: Your production Vercel URL (`https://your-records.vercel.app`)
4. Click **Deploy**.

### Step 3: Automated Cron Jobs via Vercel
The included [`vercel.json`](./vercel.json) automatically registers Vercel Cron jobs:
- `5 0 * * *`: Runs `/api/cron/rollups` every night at 00:05 UTC.
- `0 8 * * 1`: Runs `/api/cron/digest?period=week` every Monday at 08:00 UTC.
- `0 8 1 * *`: Runs `/api/cron/digest?period=month` on the 1st of every month at 08:00 UTC.

Vercel automatically sends the `CRON_SECRET` in the `Authorization` header when triggering these endpoints.

---

## Running the Test Suites

### 1. Vitest Unit & Integration Tests (50 Tests)
Runs tests for Zod validation, auth actions, records service, rollup date math and aggregations, CSV generation, Resend email templates, and recurring rule engine:
```bash
npm test
```

### 2. Playwright End-to-End Smoke Tests (12 Tests)
Runs automated browser smoke tests across Desktop Chrome and 375px Mobile Viewport:
```bash
npm run test:e2e
```

### 3. PostgreSQL Row Level Security (RLS) Isolation Test
Run the SQL verification script in your Supabase SQL Editor:
```sql
-- Located at: supabase/tests/rls_isolation_test.sql
-- Verifies User A cannot read, update, delete, or spoof User B's rows.
```

### 4. Next.js Production Build
Ensures all application routes and server components compile cleanly with zero TypeScript errors:
```bash
npm run build
```

---

## 2027 Goals Command Center (Premium Module)

- **Gating & Entitlements**: Server-side evaluation via `public.has_entitlement(user_id, 'goals_command_center')` and RLS policies across all 29 module tables. Owner role bypasses billing cleanly without synthetic payments (`scripts/promote-owner.ts` reads `OWNER_EMAIL` from env).
- **Routes**:
  - `/goals` — Today Command Screen (Live `Africa/Lagos` clock, progress rings, one-tap counters, live timetable, Dexie offline-first outbox sync, carry-over & risk banners).
  - `/goals/business` — 2,214 Pure Activity Prospecting Pipeline, 41-Team Tree (738 downlines), and 12-Month Rank Ladder.
  - `/goals/finance` — $70,500 Income Tracker with 10% automated savings reserve ($7,050 goal) and variance projection.
  - `/goals/spiritual` — 66-Book Interactive Bible Grid (1,189 chapters, Oct 25 finish forecast), 1-Hour Daily Prayer, and 4 Books log.
  - `/goals/health` — Semi-annual checkups (28 Feb / 31 Aug) & daily sleep/water/exercise tracker.
  - `/goals/material` — 8 Material Milestones & *"Shaping the Future of Young Minds"* November Event Planner.
  - `/goals/calendar` — 52-Week 2027 Roadmap & `.ics` calendar feed export.
  - `/goals/reviews` — Multi-cadence Review Wizard & Owner-approved Sponsor/Upline Accountability Reports (`/goals/share/[token]`).
  - `/goals/insights` — Daily Consistency Heatmap, Streaks, and Time-of-Day productivity breakdown.
  - `/goals/builder` — Commercial Custom Annual Plan Builder for paying subscribers.
  - `/goals/alarms` — Web Audio harmonic synthesizer, Web Speech voice-over diagnostics, Remote Escalation (+45m Email / +60m Telegram), and Native Capacitor Bridge (`capacitor.config.ts`).
  - `/goals/admin` — Owner-only telemetry dashboard for notification delivery rates and security audit logs.

See [`TESTING.md`](./TESTING.md) for complete verification instructions.

---

## Troubleshooting Guide

- **Records show up on the wrong date**: Check your profile timezone under `/settings`. All dates are stored as UTC in PostgreSQL and converted to local calendar dates based on your configured IANA timezone (e.g. `America/New_York`).
- **Weekly summary starts on Sunday instead of Monday**: Open `/settings` and toggle "Week Starts On" between Monday (ISO standard) and Sunday.
- **Emails are not received**:
  1. Ensure `RESEND_API_KEY` is configured and not the placeholder `re_12345...`.
  2. Verify your sending domain in Resend DNS settings.
  3. Check terminal logs: when `RESEND_API_KEY` is omitted, the app outputs `[Email Simulation]` to the console without failing.
- **Supabase RLS Error 42501 (insufficient_privilege)**: Ensure you are logged in and your session token has not expired. Middleware automatically refreshes tokens via cookie synchronization.

---

## License
MIT License. Built for personal privacy, performance, and daily clarity.
