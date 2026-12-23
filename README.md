# ChalksNBoard — Task Management System

Full-stack MERN task manager where users can register, sign in, manage daily tasks, track live status statistics, and view a daily quote on the dashboard.

- **Live App**: https://chalksnboard-task-manager.vercel.app
- **GitHub**: https://github.com/balkishan69/chalksnboard-task-manager

## Features

- **Authentication & Security**: Register, login, logout, logout-all (revokes all active sessions via `tokenVersion`), and session check (`/api/auth/me`) using `bcryptjs` (12 rounds) and JWTs stored strictly in **`HttpOnly`, `SameSite`, `Secure` (production) cookies** — never in `localStorage`. Includes HS256 algorithm/issuer/audience pinning, origin-based CSRF checks, MongoDB operator rejection, Helmet CSP/security headers, rate limiting, and timing-equalized login checks. Every task query is scoped strictly to the logged-in user.
- **Task management**: Create, view all, view individual task detail (`/tasks/:id`), edit, delete (with confirmation dialog), and toggle completion. Fields include title, description, priority (`Low`, `Medium`, `High`), status (`Pending`, `In Progress`, `Completed`), due date, created date, and updated date.
- **Search, filter, and sort**: Server-side search across title and description, filters by status, priority, and overdue state, and sorting by due date, priority rank, created date, or title.
- **Dashboard stats**: Live MongoDB aggregation (`GET /api/dashboard`) returning total, pending, in-progress, completed, overdue, completion rate, and priority breakdown.
- **Quote of the Day**: Dashboard fetches a daily quote through `GET /api/quote` (ZenQuotes with DummyJSON fallback), including loading skeleton, error message, and retry/refresh button.
- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, Axios, Framer Motion, and a lazy-loaded React Three Fiber chalkboard scene on login/register (with a static SVG fallback on mobile, reduced motion, or when WebGL is unavailable).

## Tech Stack

- Frontend: React.js, TypeScript, Vite, Tailwind CSS, Axios, React Router, Framer Motion, React Three Fiber, Three.js
- Backend: Node.js, Express.js, Mongoose, Zod, JWT, bcryptjs, Helmet, CORS, Express Rate Limit
- Database: MongoDB (local or Atlas)

## Project Structure

```text
Task-Management-System(ChalksNBoard)/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── components/      # Auth 3D scene, layout, hand-drawn icons, task UI
│       ├── context/         # AuthContext, TaskModalContext
│       ├── lib/             # Axios client, types, validation, dates
│       └── pages/           # Auth, Dashboard, My Tasks, TaskDetail, NotFound
├── server/                  # Express + MongoDB backend
│   ├── scripts/dev-local.mjs
│   ├── src/
│   │   ├── config/          # Env config & DB connection
│   │   ├── controllers/     # Route handlers
│   │   ├── middleware/      # Auth, Zod validation, error handling
│   │   ├── models/          # User & Task schemas
│   │   ├── routes/          # Express routers
│   │   ├── utils/           # ApiError, JWT, UTC date helpers
│   │   └── validators/      # Zod schemas
│   └── tests/api.test.js    # Integration tests (node:test + supertest)
├── API_DOCUMENTATION.md
├── postman_collection.json
└── package.json
```

## Local Setup

Requires **Node.js 18+** and **MongoDB** (local service or MongoDB Atlas URI).

1. Install dependencies:
   ```bash
   npm run install:all
   ```

2. Configure environment variables (copy the example files if you have not already):
   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```
   Set `MONGODB_URI` and a strong `JWT_SECRET` in `server/.env`:
   ```env
   PORT=5000
   NODE_ENV=development
   MONGODB_URI=mongodb://127.0.0.1:27017/chalksnboard
   JWT_SECRET=your-long-random-secret
   JWT_EXPIRES_IN=7d
   CLIENT_URL=http://localhost:5173
   QUOTE_API_URL=https://zenquotes.io/api/today
   QUOTE_FALLBACK_API_URL=https://dummyjson.com/quotes/random
   ```

3. Start the backend (Terminal 1):
   ```bash
   npm run dev:server
   ```
   If you don't have MongoDB running locally, you can start the API with a temporary local MongoDB instance instead:
   ```bash
   npm run dev:server:memory
   ```

4. Start the frontend (Terminal 2):
   ```bash
   npm run dev:client
   ```
   Open `http://localhost:5173`.

## Scripts

- `npm run test:server` — run backend integration tests (`node --test` + `supertest`)
- `npm run build` — typecheck and build the frontend production bundle

## API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | No | Health check |
| `GET` | `/api/quote` | No | Quote of the Day (`?refresh=true` bypasses cache) |
| `POST` | `/api/auth/register` | No | Register a user & set `HttpOnly` cookie |
| `POST` | `/api/auth/login` | No | Log in & set `HttpOnly` cookie |
| `POST` | `/api/auth/logout` | No | Clear session cookie |
| `POST` | `/api/auth/logout-all` | Yes | Revoke all sessions across devices |
| `GET` | `/api/auth/me` | Yes | Current authenticated user |
| `POST` | `/api/tasks` | Yes | Create task |
| `GET` | `/api/tasks` | Yes | List tasks (`q`, `status`, `priority`, `overdue`, `sort`, `order`) |
| `GET` | `/api/tasks/:id` | Yes | Fetch a single task |
| `PUT` | `/api/tasks/:id` | Yes | Update a task |
| `DELETE` | `/api/tasks/:id` | Yes | Delete a task |
| `GET` | `/api/dashboard` | Yes | Dynamic task statistics |

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for payloads and error formats, or import [postman_collection.json](./postman_collection.json) directly into Postman (register/login automatically stores `authToken`).

## Credits

- Fonts: `Caveat Brush` and `Atkinson Hyperlegible` via `@fontsource` (SIL OFL 1.1).
- Daily quotes: [ZenQuotes](https://zenquotes.io/) with [DummyJSON](https://dummyjson.com/) fallback.
