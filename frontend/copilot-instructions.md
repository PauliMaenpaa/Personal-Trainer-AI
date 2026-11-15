# Project & AI Agent Instructions

## 1. Project Overview & Scope (Frontend Only)

We are building the user interface for an AI Personal Trainer web application (**PulseAI**).

- **Strict Frontend Scope:** Another developer is building the backend and API endpoints separately. **Do NOT create, modify, or scaffold any backend code, server routes, or database logic** (ignore the `backend/` folder).
- **API Readiness:** Build all UI components against cleanly typed TypeScript interfaces (`src/types/`) and isolated mock data (`src/data/`). Keep data-fetching boundaries modular so real REST API calls can be plugged in easily later.
- **Primary UX Goal:** A simple, high-clarity, and responsive user experience focused on smart workouts, nutrition tracking, and AI-driven coaching.

## 2. Design Source & Tokens

- **Visual Reference:** Follow the layout, spacing, typography, and component hierarchy shown in the provided Figma screenshots.
- **Baseline Design Tokens:**
  - **Viewport / Grid:** Desktop-first `1440x900` layout, responsive down to tablet/mobile. Use `24px` container padding and grid gaps.
  - **Colors:**
    - Background: `#F8F9FA` (Off-white)
    - Surface / Cards: `#FFFFFF` (Pure white) with `1px solid #E5E7EB` borders
    - Primary Text: `#18181B` (Charcoal)
    - Secondary Text: `#71717A` (Muted slate)
    - Primary Accent: `#10B981` (Electric emerald)
  - **Typography:** `Inter` or `Plus Jakarta Sans` with clear visual hierarchy.
  - **Shape:** Rounded corners (`12px`–`16px` for cards, `8px` for inputs and buttons).

## 3. Core Application Views & Features

### A. Login Page (Landing View)

- Centered, clean authentication view matching the Figma screenshot.
- Branding header with product name and concise value proposition (_"Smarter workouts, adaptive nutrition, and real-time coaching."_).
- Interactive UI states (form inputs, validation states, simulated login redirect to `/dashboard`, and toggle between Sign In / Create Account) without real backend auth calls yet.

### B. Main App Layout & Navigation Sidebar

- **Fixed Left Sidebar (`240px` width):** White surface (`#FFFFFF`) with right border (`#E5E7EB`) and responsive collapse behavior.
- **Primary Navigation:**
  1. **Dashboard** (Active state with soft emerald tint)
  2. **AI Coach Chat**
  3. **Workout Plan**
  4. **Nutrition & Macros**
  5. **Exercise Library**
  6. **Progress Analytics**
- **Bottom Utility Section:**
  - **Integrations** (UI badges/status indicators for Apple Health / Garmin)
  - **Settings**
  - **User Profile Pill** (avatar, user name, and plan badge)

### C. Dashboard View

- **Top Header:** Personalized greeting, current date, and primary CTA button (`+ Start Today's Workout`).
- **Row 1 — 4-Column KPI Summary Cards:** Weekly Workouts Completed, Daily Step Count, Active Calorie & Macro Target, and Recovery & Readiness Score.
- **Row 2 — 2-Column Asymmetric Grid (65% / 35% split):**
  - **Left Card (_Today's AI-Generated Workout_):** Interactive exercise checklist (name, sets × reps, target weight, completion toggle) + **"Modify with AI"** button.
  - **Right Card (_AI Trainer Insights_):** Actionable coaching tips + interactive quick-prompt input bar (_"Ask your AI trainer..."_) with simulated mock responses.
- **Row 3 — Bottom Analytics & Schedule:** Weekly Activity & Volume Trend visualization paired with a compact Upcoming Schedule list.

## 4. Frontend Coding Standards & Architecture

- **Workspace Root:** Work exclusively inside `frontend/` (specifically `frontend/pt-ai/`).
- **Stack:** React with TypeScript (`.tsx`). Build modular, reusable UI components (e.g., `Sidebar`, `Header`, `KpiCard`, `WorkoutCard`, `AiCoachWidget`).
- **Styling:** Use clean, maintainable CSS (Tailwind CSS or CSS Modules matching the Figma tokens). Avoid inline styles.
- **Workflow:** Implement incrementally—verify routing, layout shell, and design tokens first, then build Login and Dashboard views using mock data.
