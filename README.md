# Freedom Score: frontend

Web app for the **Freedom Score** demo (FreedomProfile hackathon, SAPP case).
It shows what the LightGBM models say about each user: Freedom Score, segment, churn risk,
product recommendations, the reasons behind the score (SHAP) and a what-if simulator.

All data comes from the backend API (`freedom-backend/`). The frontend never reads the CSV files.

## Prerequisites

- **Node.js 20+** (with npm)
- The `freedom-backend` running (see below)

## 1. Start the backend first

1. Put **`SAPP hackathon.zip`** (unchanged) into `freedom-backend/data/`.
2. In `freedom-backend/`, run:
   - Windows: `start.bat`
   - Mac/Linux: `./start.sh`
3. The first run takes 5–10 minutes (it builds `db/freedom.duckdb`); after that it starts in seconds.
4. The API runs at `http://127.0.0.1:8000` (docs: `http://127.0.0.1:8000/docs`).

## 2. Start the frontend

```bash
cd freedom-frontend
npm install
npm run dev
```

Open http://localhost:5173.

If the backend runs on another address or port, create a `.env` file (see `.env.example`):

```
VITE_API_URL=http://127.0.0.1:8001
```

and restart `npm run dev`. If the backend can't be reached, the app shows a setup screen with a “Check again” button.

Production build: `npm run build`, then `npm run preview` (output in `dist/`).

## Screens

| Path | What it shows |
|---|---|
| `/` | Overview: KPIs, segments (validated on the test month), Medium churn headline, random user buttons, what-if demos |
| `/users` | User table with filters (kept in the URL) and server-side pagination |
| `/users/:id` | User profile: score gauge, churn risk, offers, “why this score” (SHAP), activity, history |
| `/users/:id/what-if` | Simulator: scenarios and manual feature edits, before/after comparison |
| `/campaigns` | Churn-risk and cross-sell lists, CSV export of the current page |
| `/model` | Metrics, product AUC/lift, feature importance, SHAP charts |

Demo links:
- `/users/474716/what-if?scenario=card_purchase&amount=20000&run=1`: 14.5 Low → 82.2 High
- `/users/1312096/what-if?scenario=goes_quiet_30_days&run=1`: 92.7 High → 79.4 Medium

## Stack

React 18, Vite, TypeScript, Tailwind CSS, TanStack Query, React Router, Recharts, lucide-react.
Typed API client: `src/api.ts`.
