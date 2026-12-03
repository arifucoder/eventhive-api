# 🎉 EventHive API

**Event & Ticket Booking Platform** — a modular REST API for managing community events, seat-limited ticket bookings and role-based event organization.

Built with **Node.js, TypeScript (strict), Express 5, PostgreSQL (raw SQL with `pg`), JWT and Zod**.

---

## 🔗 Links

| | |
| :--- | :--- |
| **Live API** | https://eventhipe.vercel.app |
| **GitHub Repo** | https://github.com/arifucoder/eventhive-api |
| **Interview Video** | https://drive.google.com/file/d/1uVSCGshtJpnU7_HDZ7JVW3XhQ9K7fgJu/view?usp=sharing |

---

## ✨ Features

- Signup / login with **bcrypt** password hashing and **JWT** authentication
- Role-based access: `attendee` and `organizer`
- Organizers create, update and delete their own events
- Public event listing with case-insensitive search (`ILIKE`) on title and description
- Ticket booking with seat validation and automatic price calculation
- Booking cancel returns seats to the event
- Seat-safe booking using **PostgreSQL transactions** and row locks (`SELECT ... FOR UPDATE`)
- Database-level integrity: `CHECK`, `UNIQUE`, `NOT NULL`, foreign keys, cascade delete, `updated_at` trigger
- **Parameterized queries only** (`$1, $2, ...`) — no SQL injection
- Centralized error handling with a custom `AppError` class and Zod validation middleware

---

## 🛠️ Tech Stack

| Technology | Usage |
| :--- | :--- |
| Node.js (22 / 24 LTS) | Runtime |
| TypeScript | `strict: true` |
| Express 5 | HTTP server, feature-based layered architecture |
| PostgreSQL + `pg` (`Pool`) | Database, raw parameterized SQL, no ORM |
| bcrypt | Password hashing (10 salt rounds) |
| jsonwebtoken | JWT sign / verify |
| Zod | Request body, params and query validation |

---

## 📂 Folder Structure

```text
src/
├── app.ts                    # express app, routes, error handlers
├── server.ts                 # db check + start server
└── app/
    ├── config/               # env.ts, db.ts (pg Pool)
    ├── db/                   # schema.ts, migrate.ts
    ├── middleware/           # auth, validate, error
    ├── modules/
    │   ├── auth/             # route → controller → service
    │   ├── event/
    │   └── booking/
    ├── routes/index.ts       # main router (/api/v1)
    ├── types/express.d.ts    # req.user type
    └── utils/                # AppError, sendResponse, jwt, transaction, validation
```

---

## 🚀 Getting Started

### 1. Clone & install

```bash
git clone https://github.com/arifucoder/eventhive-api.git
cd eventhive-api
pnpm install
```

### 2. Environment variables

Copy `.env.example` to `.env` and fill in the values:

```env
PORT=5000
DATABASE_URL=postgresql://user:password@host:5432/eventhive?sslmode=verify-full
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
```

### 3. Create tables

```bash
pnpm migrate
```

### 4. Run

```bash
pnpm dev        # development (watch mode)
pnpm build      # compile to dist/
pnpm start      # run compiled build
pnpm typecheck  # type check only
```

---

## 🗄️ Database Schema

| Table | Key columns & rules |
| :--- | :--- |
| `users` | `email` UNIQUE · `role` `attendee` \| `organizer` (default `attendee`) · password never returned |
| `events` | `total_seats > 0` · `0 <= available_seats <= total_seats` · `price >= 0` (NUMERIC 10,2) · `organizer_id → users.id` |
| `bookings` | `tickets_booked > 0` · `total_price` NUMERIC 10,2 · `status` `confirmed` \| `cancelled` · `event_id → events.id ON DELETE CASCADE` |

`created_at` / `updated_at` are set automatically; a trigger refreshes `updated_at` on every update.

---

## 🔐 Authentication

- Send the token in the `Authorization` header — both formats work:
  - `Authorization: Bearer <JWT_TOKEN>`
  - `Authorization: <JWT_TOKEN>`
- JWT payload: `{ "id": <user id>, "role": "<role>" }`
- Missing / invalid / expired token → `401` · wrong role or not the owner → `403`

---

## 🌐 API Endpoints

Base URL: `/api/v1`

| # | Method | Endpoint | Access | Description |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `POST` | `/auth/signup` | Public | Register a user |
| 2 | `POST` | `/auth/login` | Public | Login, returns JWT |
| 3 | `POST` | `/events` | Organizer | Create an event |
| 4 | `GET` | `/events?search=` | Public | List events (newest first), optional search |
| 5 | `GET` | `/events/:id` | Public | Single event with organizer |
| 6 | `PATCH` | `/events/:id` | Event owner | Update event (seat adjustment) |
| 7 | `DELETE` | `/events/:id` | Event owner | Delete event (blocked if confirmed bookings) |
| 8 | `POST` | `/bookings` | Attendee / Organizer | Book tickets |
| 9 | `GET` | `/bookings` | Authenticated | My bookings (newest first) |
| 10 | `PATCH` | `/bookings/:id/cancel` | Booking owner | Cancel a booking |

### 1. Signup — `POST /api/v1/auth/signup`

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

`role` is optional (defaults to `attendee`). Errors: `400` validation · `409` email already registered.

### 2. Login — `POST /api/v1/auth/login`

```json
{ "email": "sarah@eventhive.com", "password": "securePassword123" }
```

Returns `{ token, user }`. Errors: `400` validation · `401` invalid email or password.

### 3. Create Event — `POST /api/v1/events` (organizer)

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

`organizer_id` comes from the token; `available_seats` starts equal to `total_seats`. Errors: `400` · `401` · `403`.

### 4. Get All Events — `GET /api/v1/events?search=TypeScript`

`search` is optional, case-insensitive partial match on title or description. Empty result returns `"data": []`.

### 5. Get Single Event — `GET /api/v1/events/:id`

Includes a nested `organizer { id, name, email }`. Errors: `400` invalid id · `404` not found.

### 6. Update Event — `PATCH /api/v1/events/:id` (event owner)

```json
{ "title": "TypeScript Masterclass", "total_seats": 60 }
```

Any of `title, description, category, date, location, total_seats, price` (at least one).
When `total_seats` changes: `available_seats = new_total_seats - confirmed tickets sold` (rejected with `400` if negative).
Errors: `400` · `401` · `403` not owner · `404`.

### 7. Delete Event — `DELETE /api/v1/events/:id` (event owner)

Blocked with `400` if the event has confirmed bookings; cancelled bookings are removed with the event. Errors: `400` · `401` · `403` · `404`.

### 8. Book Tickets — `POST /api/v1/bookings`

```json
{ "event_id": 1, "tickets_booked": 2 }
```

Rules: event must exist (`404`) · organizer cannot book own event (`403`) · event must not have passed (`400`) · enough seats (`400`). `total_price = price × tickets_booked`.

### 9. My Bookings — `GET /api/v1/bookings`

Returns the caller's bookings, newest first, each with a nested `event { id, title, date, location }`.

### 10. Cancel Booking — `PATCH /api/v1/bookings/:id/cancel`

Errors: `400` invalid id / event already started · `401` · `403` not your booking · `404` · `409` already cancelled. Seats are returned to the event.

---

## 🚨 Response Format

**Success**

```json
{ "success": true, "message": "Operation description", "data": {} }
```

**Error**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

| Code | Meaning |
| :-: | :--- |
| 200 | Successful GET / PATCH / DELETE |
| 201 | Resource created |
| 400 | Validation or business-rule failure |
| 401 | Missing / invalid / expired token |
| 403 | Wrong role or not the owner |
| 404 | Resource not found |
| 409 | Duplicate email or booking already cancelled |
| 500 | Unexpected server error |
