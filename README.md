# EventHive API

A modular REST API for managing community events and ticket bookings. EventHive supports two user roles: **attendee** and **organizer**. Organizers can create and manage their own events, while authenticated users can book tickets for eligible events and manage their own bookings.

> **Assignment:** EventHive – Assignment 2  
> **Project type:** Backend REST API  
> **Current status:** Core database schema and the main Auth, Event, and Booking modules are being implemented. Review the **Implementation status and final checks** section before submission.



---

## Features

### Authentication

- User registration with `attendee` as the default role.
- Supports the `attendee` and `organizer` roles only.
- Password hashing with `bcrypt`.
- Login credential verification using `bcrypt.compare()`.
- Protected routes use an authentication middleware and the authenticated user's ID is taken from `req.user`, not trusted from the request body.

### Events

- Organizer event creation.
- Public event listing, newest events first.
- Public single-event lookup.
- Event update and deletion endpoints.
- Event capacity and price constraints at the database level.
- Each event is linked to its organizer through `organizer_id`.

### Bookings

- Authenticated attendees and organizers can book another organizer's event.
- An organizer cannot book their own event.
- Booking validates the event, event date, ticket quantity, and available seats.
- The backend calculates `total_price`; the client does not supply the price.
- Available seats decrease when a booking succeeds.
- A user's booking history includes related event details through an SQL `JOIN`.
- Users can cancel only their own bookings, subject to the event-time and booking-status rules.
- Cancelling a booking restores the reserved seats.
- Booking and seat updates use PostgreSQL transactions to keep related changes consistent.

---

## Technology stack

| Technology | Purpose |
|---|---|
| Node.js (LTS) | JavaScript runtime |
| TypeScript | Type-safe application development (`strict` mode) |
| Express.js 5 | REST API and middleware |
| PostgreSQL | Relational database |
| `pg` (`Pool`) | PostgreSQL connection pooling and parameterized SQL queries |
| `bcrypt` | Password hashing and password comparison |
| `jsonwebtoken` | JWT verification and authentication |
| Custom `AppError` | Application errors with HTTP status codes |
| Centralized error middleware | Consistent API error responses |

Zod is optional in the assignment. Add it only if request validation is implemented with Zod in this codebase.

---

## User roles and permissions

| Action | Attendee | Organizer |
|---|---:|---:|
| Register and log in | Yes | Yes |
| Browse and search events | Yes | Yes |
| Create events | No | Yes |
| Update own events | No | Yes |
| Delete own events | No | Yes |
| Book another organizer's event | Yes | Yes |
| Book own event | Not applicable | No |
| View own booking history | Yes | Yes |
| Cancel own booking | Yes | Yes |

The role type used by the application is:

```ts
export type UserRole = "attendee" | "organizer";
```

For protected endpoints, the authenticated user's identity and role must come from a verified JWT. Do not accept `organizer_id` or `attendee_id` from the client as the source of identity.

---

## Project structure

The project follows a feature-based, layered structure. Each feature has its own route, controller, service, and interface files.

```text
A2B8/
├── src/
│   ├── config/
│   │   └── index.ts
│   ├── database/
│   │   └── db.ts
│   ├── middleware/
│   │   ├── auth.ts
│   │   └── error.middleware.ts
│   ├── module/
│   │   ├── auth/
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.interface.ts
│   │   │   ├── auth.route.ts
│   │   │   └── auth.service.ts
│   │   ├── event/
│   │   │   ├── event.controller.ts
│   │   │   ├── event.interface.ts
│   │   │   ├── event.route.ts
│   │   │   └── event.service.ts
│   │   └── booking/
│   │       ├── booking.controller.ts
│   │       ├── booking.interface.ts
│   │       ├── booking.route.ts
│   │       └── booking.service.ts
│   ├── types/
│   │   └── express.d.ts
│   ├── utils/
│   │   └── AppError.ts
│   ├── app.ts
│   └── server.ts
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── tsconfig.json
```

> The tree lists the files discussed during development. Adjust it to match the actual files in the repository. If the authentication or error middleware uses a different filename, update the tree accordingly.

### Layer responsibilities

- **Route:** Declares the HTTP method, endpoint, and middleware order.
- **Middleware:** Verifies authentication, checks authorization, and forwards errors.
- **Controller:** Reads request data, calls the service, and sends the HTTP response.
- **Service:** Applies business rules and coordinates database operations.
- **Database:** Stores records and enforces relational constraints.

---

## Database design

The database contains three main tables: `users`, `events`, and `bookings`.

### 1. `users`

Stores both attendee and organizer accounts.

| Column | Type / rule | Description |
|---|---|---|
| `id` | `SERIAL PRIMARY KEY` | Unique user ID |
| `name` | `VARCHAR(255) NOT NULL` | Display name |
| `email` | `VARCHAR(255) UNIQUE NOT NULL` | Login email |
| `password` | `VARCHAR(255) NOT NULL` | Hashed password; never return it from an API |
| `role` | `VARCHAR(20) NOT NULL DEFAULT 'attendee'` | `attendee` or `organizer` |
| `created_at` | `TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP` | Account creation time |
| `updated_at` | `TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP` | Last update time |

A `CHECK` constraint restricts `role` to `attendee` or `organizer`.

### 2. `events`

Stores events created by organizers.

| Column | Type / rule | Description |
|---|---|---|
| `id` | `SERIAL PRIMARY KEY` | Unique event ID |
| `title` | `VARCHAR(255) NOT NULL` | Event title |
| `description` | `TEXT NOT NULL` | Event description |
| `category` | `VARCHAR(100) NOT NULL` | Event category |
| `date` | `TIMESTAMPTZ NOT NULL` | Event date and time |
| `location` | `TEXT NOT NULL` | Venue or online location |
| `total_seats` | `INTEGER NOT NULL CHECK (total_seats > 0)` | Maximum capacity |
| `available_seats` | `INTEGER NOT NULL` | Seats currently available |
| `price` | `NUMERIC(10, 2) NOT NULL CHECK (price >= 0)` | Price per ticket |
| `organizer_id` | Foreign key to `users.id` | User who created the event |
| `created_at` | `TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP` | Event creation time |
| `updated_at` | `TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP` | Last update time |

A check constraint ensures `available_seats` is never below zero or greater than `total_seats`.

### 3. `bookings`

Stores ticket reservations.

| Column | Type / rule | Description |
|---|---|---|
| `id` | `SERIAL PRIMARY KEY` | Unique booking ID |
| `event_id` | Foreign key to `events.id` | Booked event |
| `attendee_id` | Foreign key to `users.id` | User who made the booking (attendee or organizer) |
| `tickets_booked` | `INTEGER NOT NULL CHECK (tickets_booked > 0)` | Number of tickets |
| `total_price` | `NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0)` | Calculated booking total |
| `status` | `VARCHAR(20) NOT NULL DEFAULT 'confirmed'` | `confirmed` or `cancelled` |
| `created_at` | `TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP` | Booking creation time |
| `updated_at` | `TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP` | Last update time |

A check constraint restricts booking status to `confirmed` or `cancelled`.

### Relationships

```text
users.id       1 ─────── many events.organizer_id
users.id       1 ─────── many bookings.attendee_id
events.id      1 ─────── many bookings.event_id
```

- `events.organizer_id` references `users.id` with `ON DELETE RESTRICT`.
- `bookings.event_id` references `events.id` with `ON DELETE CASCADE`.
- `bookings.attendee_id` references `users.id` with `ON DELETE RESTRICT`.

`FOREIGN KEY` constraints enforce relationships when data is inserted. SQL `JOIN` is used later when an API needs related data from multiple tables, such as organizer details for an event or event details in a booking history response.

### Timestamps

The database initialization currently defines a PostgreSQL trigger function to update `updated_at` on row updates. Ensure the function and its three triggers are created successfully. If using this trigger approach, avoid needing to duplicate timestamp-update logic in every service query.

---

## Getting started

### Prerequisites

- Node.js 22.x or 24.x LTS
- npm
- PostgreSQL database (local or hosted)

### 1. Clone the repository

```bash
git clone <YOUR_PUBLIC_GITHUB_REPOSITORY_URL>
cd A2B8
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root. Use the `.env.example` section below as a template.

### 4. Create a PostgreSQL database

Create a database, for example:

```sql
CREATE DATABASE eventhive_db;
```

Set its connection string as `DATABASE_URL` in `.env`.

### 5. Start the development server

```bash
npm run dev
```

The application initializes the `users`, `events`, and `bookings` tables when the database initialization function is called during server startup.

> `CREATE TABLE IF NOT EXISTS` does not modify an existing table. If the schema changes after a table has already been created, use a proper SQL migration or `ALTER TABLE` statement. Do not drop tables containing data just to apply a schema change.

---

## Environment variables

Create `.env.example` with the following keys. Never commit the real `.env` file or production secrets.

```env
PORT=5000
DATABASE_URL=postgresql://<username>:<password>@<host>:5432/<database_name>
JWT_SECRET=<strong_random_secret>
JWT_EXPIRES_IN=7d
```

The application config should map `DATABASE_URL` to the database connection setting used by `pg.Pool` (for example, `config.dataBaseUrl`). The JWT variables are required by the authentication implementation. Do not publish real credentials or tokens.

---

## API documentation

Base URL for local development:

```text
http://localhost:5000/api/v1
```

### Authentication

#### 1. Register a user

```http
POST /auth/signup
Content-Type: application/json
```

Request body:

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

`role` is optional. If omitted, it defaults to `attendee`.

Expected success status: `201 Created`.

The response must not include the password.

#### 2. Log in

```http
POST /auth/login
Content-Type: application/json
```

Request body:

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

Expected success status: `200 OK`.

**Assignment response contract:** the login response must contain `data.token` and `data.user`, where the user object contains `id`, `name`, `email`, and `role`. Invalid email and invalid password must return the same `401` message.

### Events

#### 3. Create an event

```http
POST /events
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

Organizer role required.

Request body:

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "A practical event about TypeScript and modular backend design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

The backend obtains `organizer_id` from the verified JWT user ID and initializes `available_seats` to `total_seats`. Do not accept either field from the client.

Expected success status: `201 Created`.

#### 4. Get all events

```http
GET /events
```

Public endpoint. Returns all events ordered by `created_at` descending.

Optional case-insensitive search:

```http
GET /events?search=TypeScript
```

Search should match `title` or `description` using PostgreSQL `ILIKE`. An empty result should return `200 OK` with `data: []`.

#### 5. Get one event

```http
GET /events/:id
```

Public endpoint. Returns the event and its organizer object containing `id`, `name`, and `email`.

Expected errors: `400` for an invalid ID and `404` when the event does not exist.

#### 6. Update an event

```http
PATCH /events/:id
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

Only the organizer who created the event may update it. At least one updatable field must be supplied. Supported fields:

- `title`
- `description`
- `category`
- `date`
- `location`
- `total_seats`
- `price`

When `total_seats` changes, the backend must calculate confirmed tickets already sold and set:

```text
available_seats = new_total_seats - confirmed_tickets_sold
```

Reject the update with `400` if the new total is lower than the number of confirmed tickets already sold. A price change applies only to future bookings; existing `total_price` values must not change.

#### 7. Delete an event

```http
DELETE /events/:id
Authorization: Bearer <JWT_TOKEN>
```

Only the event's organizer may delete it. Before deleting, reject with `400` if the event has any `confirmed` bookings. If no confirmed bookings remain, the event can be deleted; remaining cancelled bookings are removed through the event foreign key's `ON DELETE CASCADE` rule.

### Bookings

All booking endpoints require a valid JWT. Both attendees and organizers may book another organizer's event. An organizer cannot book their own event.

#### 8. Create a booking

```http
POST /bookings
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

Request body:

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

The backend obtains `attendee_id` from the authenticated JWT user. The client must not supply `attendee_id` or `total_price`.

Business rules:

1. The event must exist (`404` if not).
2. The authenticated user must not be the event's organizer (`403` if it is their own event).
3. The event date must be in the future (`400` if it has passed or started).
4. There must be enough available seats (`400` if insufficient).
5. The backend calculates `total_price = event.price * tickets_booked`.
6. Available seats are decremented and a `confirmed` booking is inserted.
7. Seat update and booking insertion must be performed in one database transaction.

Expected success status: `201 Created`.

#### 9. Get the authenticated user's bookings

```http
GET /bookings
Authorization: Bearer <JWT_TOKEN>
```

Returns only the authenticated user's bookings, newest first. Each booking includes an `event` object with `id`, `title`, `date`, and `location`. An empty result returns `200 OK` with `data: []`.

#### 10. Cancel a booking

```http
PATCH /bookings/:id/cancel
Authorization: Bearer <JWT_TOKEN>
```

The booking must belong to the authenticated user. The backend must:

1. Return `404` if the booking does not exist.
2. Return `403` if it belongs to another user.
3. Return `409` if it is already cancelled.
4. Return `400` if the event has already started or passed.
5. Change the booking status to `cancelled`.
6. Add the cancelled ticket count back to the event's `available_seats`.
7. Update the booking and event in one transaction.

Expected success status: `200 OK`.

---

## Booking calculations and rules

Example event:

| Field | Value |
|---|---:|
| `total_seats` | 50 |
| `available_seats` | 50 |
| `price` | 1,500.00 |

A user books 2 tickets:

```text
Total price = ticket price × tickets booked
            = 1,500.00 × 2
            = 3,000.00

Available seats after booking = 50 − 2 = 48
```

If the user cancels that booking before the event starts:

```text
Available seats after cancellation = 48 + 2 = 50
Booking status = cancelled
```

The booking total is stored at booking time. If the event's ticket price changes later, the existing booking total must remain unchanged.

---

## Error response format

Success response format:

```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}
```

Error response format:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    {
      "field": "tickets_booked",
      "message": "Must be at least 1"
    }
  ]
}
```

The `errors` array is optional for business-rule errors. Never return stack traces, database internals, or raw SQL errors to API clients.

### HTTP status codes

| Status | Meaning in this API |
|---:|---|
| `200` | Successful GET, PATCH, or DELETE |
| `201` | User, event, or booking created |
| `400` | Invalid input or failed business rule |
| `401` | Missing, invalid, or expired token; invalid login credentials |
| `403` | Wrong role, own-event booking, or resource not owned by the user |
| `404` | Requested event or booking does not exist |
| `409` | Duplicate email or booking already cancelled |
| `500` | Unexpected server/database error |

---

## Implementation status and final checks

The following items are based on the code shared during development. Verify the actual repository before treating any item as complete.

### Shown in the shared code

- [x] PostgreSQL connection pool using `pg.Pool`.
- [x] `users`, `events`, and `bookings` table creation.
- [x] Primary keys, foreign keys, `NOT NULL`, `UNIQUE`, `CHECK`, and `DEFAULT` constraints in the schema.
- [x] Timestamp trigger function and triggers for the three tables.
- [x] Signup service with password hashing and duplicate-email checks.
- [x] Event create/list/single-read/update/delete service functions.
- [x] Booking creation with event lookup, own-event restriction, date check, seat check, transaction, and booking insert.
- [x] Booking history query using `JOIN` and `json_build_object`.
- [x] Booking cancellation logic with ownership/status/date checks and seat restoration.

### Verify or finish before final submission

- [ ] Confirm the login service returns the assignment-required JWT token and safe user object. The shared earlier login implementation only showed credential comparison; token generation must be verified in the current code.
- [ ] Confirm the `auth` middleware verifies the JWT and attaches `{ id, role }` to `req.user`.
- [ ] Confirm the event creation route runs authentication middleware before the controller and only organizers can create events.
- [ ] Confirm event update uses **PATCH**, not PUT, as required by the assignment.
- [ ] Add and test ownership checks for event update and deletion.
- [ ] For event seat updates, count confirmed tickets and reject a new total that is below tickets sold. Keep available seats unchanged when `total_seats` is not supplied.
- [ ] Before event deletion, block deletion when confirmed bookings exist.
- [ ] Confirm single-event response includes the organizer object (`id`, `name`, `email`).
- [ ] Confirm event list search uses case-insensitive partial matching on title or description.
- [ ] Fix and verify explicit SQL type casts in booking price calculation if PostgreSQL reports `unknown * unknown`.
- [ ] In booking transactions, only run `ROLLBACK` after `BEGIN` succeeds, and always release the client in `finally`.
- [ ] Test concurrent bookings and ensure the event row is locked with `SELECT ... FOR UPDATE` before checking and changing available seats.
- [ ] Test every required success and error status with Postman or another API client.
- [ ] Confirm the response body keys and structure match the assignment exactly.

---

## Deployment

The assignment permits the backend to be deployed on **Render**, **Railway**, or **Vercel**, with PostgreSQL hosted on **NeonDB**, **Supabase**, or **Aiven**.

Add the actual public URLs after deployment:

- **Live API URL:** `<ADD_YOUR_DEPLOYED_API_URL>`
- **GitHub repository:** `<ADD_YOUR_PUBLIC_GITHUB_REPOSITORY_URL>`
- **Hosted database provider:** `<NeonDB / Supabase / Aiven>`

Do not publish database credentials, JWT secrets, or private tokens.

---

## Technical interview video

The assignment requires answers to any two of the following topics. Each answer should be 2–4 minutes, recorded in landscape mode, with your face visible. Upload the video to Google Drive with “Anyone with the link” access or to YouTube as Unlisted.

1. JWT Authentication Flow
2. Role-Based Authorization (RBAC)
3. SQL Injection and Parameterized Queries
4. PostgreSQL Database Connection Pooling (`pg.Pool`)
5. Centralized Error Handling in Express

Add the public video link here when ready:

- **Interview video:** `<ADD_YOUR_PUBLIC_VIDEO_LINK>`

---

## Development notes

- Use parameterized SQL queries (`$1`, `$2`, ...) for all user-provided values.
- Never store plain-text passwords.
- Never trust `organizer_id`, `attendee_id`, or `total_price` supplied by the client.
- Keep business logic in services and HTTP request/response handling in controllers.
- Keep the centralized error middleware after all routes in `app.ts`.
- Do not commit `.env`, `node_modules`, or `dist` unless the project configuration specifically requires it.

