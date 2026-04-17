# Glucose Diet Tracker — Design Document

Date: 2026-04-17

## Overview

A general-purpose web app for tracking glucose readings, meals, insulin intake, and receiving AI-generated dietary insights. Single-user, no authentication required. Built for personal deployment with a polished, shareable product quality.

## Architecture

- **Framework:** Next.js 14+ (App Router)
- **Database:** SQLite via Prisma ORM
- **AI:** Claude API (vision for image import, text for dietary insights)
- **Auth:** None (single user)
- **Styling:** Tailwind CSS + shadcn/ui
- **Charts:** Recharts
- **Deployment:** Local dev first, Vercel-ready

### Folder Structure

```
glucose-diet-tracker/
├── app/                  # Next.js App Router pages & API routes
├── components/           # React UI components
├── lib/                  # DB client, Claude API client, utilities
├── prisma/               # Schema + migrations
├── public/
└── docs/plans/
```

## Data Model

### GlucoseReading
- id, timestamp, value (mg/dL), notes, source (manual | image_import)

### GlucoseImport
- id, image_path, raw_extracted_data (JSON), status (pending | processed | failed), created_at

### Meal
- id, timestamp, name, description, carbs_g, glycemic_index (optional), notes

### InsulinDose
- id, timestamp, units, insulin_type (rapid | long-acting | mixed), notes

### MealGlucoseLink
- id, meal_id, glucose_reading_id (links meals to readings within a time window)

### Insight
- id, timestamp, content (text), generated_by (claude), related_meal_ids (JSON), related_reading_ids (JSON)

## Features & Pages

| Route | Description |
|-------|-------------|
| `/` | Dashboard: 24hr glucose chart, recent meals, insulin markers, latest insight, quick-log buttons |
| `/log/glucose` | Manual glucose reading entry |
| `/log/meal` | Meal logging form |
| `/log/insulin` | Insulin dose entry (units, type, timestamp, notes) |
| `/import` | Upload glucose monitor screenshot → Claude vision extracts readings → user confirms → save |
| `/insights` | List of AI-generated insights with expandable detail |
| `/history` | Full glucose, meal, and insulin history with date range filtering and charts |

## Image Import Flow

1. User uploads a screenshot of their glucose monitor
2. Claude vision API extracts glucose readings (timestamp + value) from the image
3. Extracted readings are displayed in a confirmation table alongside the original image
4. User confirms (or edits) before readings are saved as GlucoseReading records linked to the GlucoseImport

## AI Insights Flow

1. User requests an insight after a meal + surrounding glucose readings exist
2. Claude receives: meal details, insulin doses, and glucose readings in a pre/post meal window
3. Claude returns plain-language analysis of glucose response + dietary recommendation
4. Insight is saved and surfaced on the dashboard and `/insights` page

## UI/UX

- **Theme:** Dark mode default, clean and medical-adjacent but approachable
- **Dashboard:** Primary view with at-a-glance status and quick-log buttons for glucose, meal, and insulin
- **Chart:** 24hr glucose line chart with meal and insulin dose markers; zoomable to longer ranges
- **Import:** Side-by-side layout — uploaded screenshot + extracted readings table
- **Insights:** Card-based layout with expandable detail view
