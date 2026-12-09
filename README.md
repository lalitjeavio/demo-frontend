# demo-frontend

A calculator web app (React 19, Vite, TypeScript, Tailwind CSS 4). It builds the expression you type and sends it to `demo-backend`, which calculates and saves it. The history of calculations is shown next to the calculator: reuse a result or an expression, delete one row, or clear everything. The history is shared and survives a refresh.

## Prerequisites

- Node 24 and npm.
- `demo-backend` running (see its README). Its `CORS_ALLOWED_ORIGINS` must include this app's origin (for local development, `http://localhost:5173`).

## Setup

```bash
cp .env.example .env   # then set VITE_API_BASE_URL to the backend's address
npm install
```

`.env.example` lists every variable with a placeholder. Never put a secret in a `VITE_*` variable: it ends up in the browser bundle.

## Run, test, build

```bash
npm run dev     # start the dev server
npm test        # run the tests once
npm run lint    # ESLint and Prettier check
npm run build   # type-check and build to dist/
```
