# MentorMind AI — Frontend Prototype

A minimal, frontend-only UI/UX prototype for MentorMind AI: login → dashboard → sidebar navigation → empty placeholder pages. No backend, no auth, no APIs — static mock data only.

## Stack
React + TypeScript + Tailwind CSS (v4) + React Router

## Run locally
```bash
npm install
npm run dev
```
Then open the printed local URL (defaults to http://localhost:5173).

## Build
```bash
npm run build
npm run preview
```

## Flow
- `/login` — Sign in with any email/password → navigates to `/dashboard` (no real auth)
- `/dashboard` — Fully designed page: goal card, today's recommendation, Learning DNA snapshot, skill overview, recent activity
- Sidebar links (`/aimtracker`, `/learning-dna`, `/knowledge-graph`, `/ai-tutor`, `/quiz`, `/planner`, `/resources`, `/analytics`, `/settings`) — each renders a shared `PlaceholderPage` component with the sidebar still visible, proving routing works
- Sidebar collapses into a mobile drawer below the `md` breakpoint

## Structure
```
src/
  components/   AppLayout, Sidebar, TopHeader, GoalCard, RecommendationCard,
                StatCard, SkillOverview, SkillProgress, RecentActivity,
                PlaceholderPage, LoginForm
  pages/        LoginPage, DashboardPage, PlaceholderRoutePage, AuthPlaceholderPage
  data/         mockData.ts (static student/goal/skill data), navigation.ts (nav config)
```

All data in `src/data/mockData.ts` is static and hardcoded — no calculations, no persistence, no API calls.
