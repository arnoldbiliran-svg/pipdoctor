# 02 — Complete Technology Stack

## Purpose of this document
A full inventory of every technology used in PipDoctor, explained in plain
language for readers who may not have a programming background.

---

## Frontend

| Technology | What it is, in plain terms |
|---|---|
| **React 18** | A JavaScript library for building user interfaces out of reusable "components" (think: LEGO blocks for web pages — a button, a panel, a chart are each their own reusable piece). |
| **JavaScript (ES modules, JSX)** | The programming language the whole app is written in. JSX is a syntax extension that lets HTML-like markup live directly inside JavaScript code, which is how React components describe what they look like. |
| **Vite 5** | The build tool. It runs a fast local development server (so changes you make appear in the browser almost instantly) and bundles the app into optimized files for real use (`npm run build`). |
| **Plain CSS with CSS custom properties (variables)** | All styling lives in one file, `src/index.css`, using CSS variables (like `--pulse-green`) so colors and fonts are defined once and reused everywhere — no CSS framework (like Bootstrap or Tailwind) is used. |
| **`technicalindicators` (npm package)** | A pre-built, well-tested library that calculates standard trading indicators — EMA, RSI, MACD, ATR — so the app doesn't have to implement that math by hand. |
| **Google Fonts (IBM Plex Mono / IBM Plex Sans)** | Loaded via a `<link>` tag in `index.html` for the app's visual style — technical, monospace-leaning, meant to evoke a clinical/diagnostic readout. |

### What's explicitly *not* used
- No UI component library (no Material UI, no Bootstrap, no shadcn/ui)
- No state-management library (no Redux, no Zustand) — all state is handled
  with React's built-in `useState`/`useEffect`/custom hooks
- No routing library — navigation between Diagnose/Journal/Backtest is a
  simple `useState` tab switch in `App.jsx`, not URL-based routing
- No TypeScript — the project is plain JavaScript

## Backend

**There is no backend server.** See
[05-Backend-and-Data-Layer.md](./05-Backend-and-Data-Layer.md) for the full
explanation. All "backend-like" work (fetching market data, computing
indicators, scoring confluences) happens in the user's own browser.

## Database

**There is no database.** The only persisted data is the trade journal,
stored in the browser's `localStorage`. See
[06-Data-Storage.md](./06-Data-Storage.md).

## DevOps

| Item | Status |
|---|---|
| Docker | Not used. TBC if containerization is ever wanted for deployment. |
| GitHub / version control | TBC — not set up as part of this work. See [10-Repository-Guidelines.md](./10-Repository-Guidelines.md) for recommendations if/when a repository is created. |
| CI/CD | Not set up. |
| Environment variables | One: `VITE_TWELVE_DATA_API_KEY`, loaded from a local `.env` file by Vite. See [13-Environment-Variables.md](./13-Environment-Variables.md). |
| Deployment platform | None configured yet — currently runs only via local development server (`npm run dev`). See [15-Deployment-Guide.md](./15-Deployment-Guide.md) for options if/when this is needed. |

## AI components

**None at runtime.** PipDoctor was *built* collaboratively with an AI
assistant (Claude), but the shipped application itself contains no AI
models, no LLM calls, and no AI-generated content at runtime — every
calculation (EMA, RSI, pattern detection, scoring) is deterministic,
ordinary code with no machine learning involved.

## External services

| Service | What it's for |
|---|---|
| **Twelve Data** (`api.twelvedata.com`) | The only external API the app calls. Provides real historical and recent hourly candle (price) data for currency pairs. Free tier, requires a personal API key. See [08-External-Services.md](./08-External-Services.md) for full details, rate limits, and cost. |

No other third-party services (no email provider, no analytics, no error
monitoring, no authentication provider) are used.

## Summary diagram

```mermaid
graph TD
    subgraph "User's Browser (entire application runs here)"
        UI[React UI Components]
        Engine[Analysis Engine<br/>EMA/RSI/MACD/patterns/backtest]
        Storage[localStorage<br/>Journal data]
        UI --> Engine
        UI --> Storage
    end
    Engine -->|fetch, only when Live mode is on| TD[Twelve Data API]
    TD -->|hourly candle data| Engine
```
