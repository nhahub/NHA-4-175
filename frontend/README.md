# Pathora — Frontend

React SPA client for the Pathora AI Career Assistant. Talks to the [backend](../backend) REST API.

## Prerequisites

- Node.js 18+
- The backend running at `http://localhost:7000` (see [backend/README.md](../backend/README.md) or the root [README](../README.md) for Docker Compose)

## Setup

```bash
npm install
npm run dev
```

App runs at http://localhost:5173.

The API base URL is currently hardcoded to `http://localhost:7000` in
[`src/api/client.js`](src/api/client.js) — change it there if the backend runs
elsewhere.

## Scripts

| Command         | Purpose                                  |
| ---------------- | ----------------------------------------- |
| `npm run dev`    | Start the Vite dev server with HMR         |
| `npm run build`  | Production build to `dist/`                |
| `npm run lint`   | ESLint (also run in CI)                    |
| `npm run preview`| Preview the production build locally       |

## Project Structure

```
src/
├── api/            # axios client + per-resource API calls (auth, sessions)
├── components/     # Navbar, shared UI primitives, DevTools/TracePanel (dev-only trace viewer)
├── context/        # auth-context.js (context object), AuthContext.jsx (provider), useAuth.js (hook)
├── pages/          # one file + CSS module per screen (Login, Upload, Exam, Results, History, ...)
├── App.jsx         # routes + route guards
└── main.jsx        # entry point
```

`useAuth`/`AuthContext` are split across three files instead of one — this is
required by `eslint-plugin-react-refresh`, which only allows a file to export
React components if it wants Fast Refresh (HMR) to work correctly for that
file; the context object and the hook both live in plain (non-component)
modules.

## Notes

- Styling is CSS Modules per component/page (no Tailwind/UI library).
- `TracePanel` (dev-only) visualizes backend request/LLM traces from `GET /api/traces`; it's rendered only when `import.meta.env.DEV` is true.
