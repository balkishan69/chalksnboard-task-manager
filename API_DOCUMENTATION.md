# CHALKSNBOARD REST API Documentation

Base URL (local development): `http://localhost:5000/api`

All protected endpoints authenticate via an **`HttpOnly`, `SameSite=Lax` session cookie** (`cnb_session`, `Secure` in production) set automatically on register and login. Postman stores and sends it automatically via its cookie jar. An `Authorization: Bearer <token>` header is also accepted as a fallback for CLI tools.

The browser app never stores JWTs in `localStorage` or `sessionStorage`. State-changing requests are also guarded by origin verification (CSRF protection) and MongoDB operator sanitization.

Error responses share a consistent JSON shape:

```json
{
  "success": false,
  "message": "Human-readable summary",
  "errors": [{ "field": "email", "message": "Enter a valid email address." }]
}
```

---

## 1. System & Third-Party Integration

### `GET /api/health`
Returns service liveness metadata (`200 OK`).

### `GET /api/quote`
Proxies a public Quote of the Day REST API (`zenquotes.io/api/today`, with fallback `dummyjson.com/quotes/random`), caches the result for 6 hours, and accepts `?refresh=true` to bypass the cache.

- **200 OK**: `{ success: true, cached: boolean, data: { text, author, source, fetchedAt } }`
- **503 Service Unavailable**: Returned when upstream providers are unreachable.

---

## 2. Authentication

### `POST /api/auth/register`
Creates a new user account with bcrypt password hashing (12 salt rounds) and sets the `cnb_session` `HttpOnly` JWT cookie (never exposes the raw token in JSON or `localStorage`).

- **Body**: `{ "name": string, "email": string, "password": string (min 8, letters + numbers) }`
- **201 Created**: `{ success: true, message, data: { user: { id, name, email, createdAt, updatedAt } } }`
- **400 Bad Request**: Validation failure
- **409 Conflict**: Email already registered

### `POST /api/auth/login`
Verifies email + password against the stored bcrypt hash (with timing-equalized dummy check for unknown emails) and sets the `cnb_session` `HttpOnly` JWT cookie.

- **Body**: `{ "email": string, "password": string }`
- **200 OK**: `{ success: true, message, data: { user } }`
- **401 Unauthorized**: Invalid credentials

### `GET /api/auth/me` *(Protected)*
Returns the currently authenticated user profile (`200 OK`).

### `POST /api/auth/logout`
Clears the `cnb_session` cookie (`200 OK`).

### `POST /api/auth/logout-all` *(Protected)*
Increments `tokenVersion` on the user record to revoke all active sessions across devices and clears the cookie (`200 OK`).

---

## 3. Tasks *(All Protected & Scoped to `req.user._id`)*

### `POST /api/tasks`
Creates a new task owned by the signed-in user.

- **Body**:
  - `title` (string, required, 1–120 chars)
  - `description` (string, optional, max 2000 chars)
  - `priority` (`"Low" | "Medium" | "High"`, default `"Medium"`)
  - `status` (`"Pending" | "In Progress" | "Completed"`, default `"Pending"`)
  - `dueDate` (ISO date string, required)
- **201 Created**: `{ success: true, message, data: Task }`

### `GET /api/tasks`
Lists only the signed-in user's tasks with server-side search, filter, and sort.

- **Query params**:
  - `q`: case-insensitive match on `title` or `description`
  - `status`: `All | Pending | In Progress | Completed`
  - `priority`: `All | Low | Medium | High`
  - `overdue`: `true | false` (anchored at UTC midnight start-of-day)
  - `sort`: `dueDate | createdAt | updatedAt | priority | title` (priority uses MongoDB rank aggregation `High=3, Medium=2, Low=1`)
  - `order`: `asc | desc`
- **200 OK**: `{ success: true, count, data: Task[] }`

### `GET /api/tasks/:id`
Returns one task owned by the signed-in user (`200 OK`, `400` malformed ObjectId, `404` not found or owned by another user).

### `PUT /api/tasks/:id`
Updates one or more fields on a task owned by the signed-in user (`200 OK`, `400` empty/invalid payload, `404` not found).

### `DELETE /api/tasks/:id`
Deletes a task owned by the signed-in user (`200 OK`, `404` not found).

---

## 4. Dashboard *(Protected)*

### `GET /api/dashboard`
Runs a single MongoDB `$facet` aggregation pipeline scoped strictly to `req.user._id`:

```json
{
  "success": true,
  "data": {
    "totalTasks": 5,
    "pendingTasks": 2,
    "inProgressTasks": 1,
    "completedTasks": 2,
    "overdueTasks": 2,
    "completionRate": 40,
    "priorityBreakdown": { "Low": 1, "Medium": 2, "High": 2 },
    "upcomingTasks": [],
    "recentTasks": [],
    "asOf": "2026-12-23T00:00:00.000Z"
  }
}
```
