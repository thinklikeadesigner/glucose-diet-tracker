# Glucose Diet Tracker

A personal web app for tracking glucose readings, meals, insulin intake, and receiving AI dietary insights powered by Claude.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.local.example` to `.env.local` and add your Anthropic API key:
   ```
   ANTHROPIC_API_KEY=your_key_here
   ```

3. Run database migrations:
   ```bash
   npx prisma migrate dev
   ```

4. Start the dev server:
   ```bash
   npm run dev
   ```

Open http://localhost:3000.

## Features

- **Dashboard** — 24hr glucose chart with meal and insulin markers, quick-log buttons
- **Log Glucose** — Manual glucose reading entry (mg/dL)
- **Log Meal** — Meal logging with name, carbs, and glycemic index
- **Log Insulin** — Insulin dose tracking (rapid, long-acting, mixed)
- **Import** — Upload glucose monitor screenshots; Claude vision extracts readings automatically
- **Insights** — AI-generated dietary analysis per meal using Claude
- **History** — Date-filtered view of all data with trend chart and per-meal insight generation
