# DineBook — Backend

REST API for the DineBook restaurant reservation platform. Built with **Node.js**, **Express v5**, and **MongoDB (Mongoose)**.

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Project Structure](#project-structure)
3. [Environment Variables](#environment-variables)
4. [Getting Started](#getting-started)
5. [Database Models](#database-models)
6. [API Reference](#api-reference)
   - [Health](#health)
   - [Auth](#auth)
   - [Restaurants](#restaurants)
   - [Bookings](#bookings)
   - [Admin](#admin)
7. [Middleware](#middleware)
8. [Services & Utilities](#services--utilities)
9. [Error Handling](#error-handling)
10. [Rate Limiting](#rate-limiting)
11. [Seeding the Database](#seeding-the-database)
12. [API Documentation (Swagger)](#api-documentation-swagger)

---

## Tech Stack

| Layer        | Technology                         |
|--------------|------------------------------------|
| Runtime      | Node.js (CommonJS)                 |
| Framework    | Express v5.2                       |
| Database     | MongoDB via Mongoose v9            |
| Auth         | JWT + HTTP-only cookies            |
| Password     | bcryptjs (12 salt rounds)          |
| Security     | Helmet, CORS, express-rate-limit   |
| API Docs     | Swagger (swagger-jsdoc + swagger-ui-express) |
| Dev server   | nodemon                            |

---

## Project Structure

```
backend/
├── config/
│   ├── db.js                  # MongoDB connection
│   └── swagger.js             # Full OpenAPI 3.0 spec (inline)
│
├── controllers/
│   ├── authController.js      # register, login, logout, getMe, updateMe, updatePassword
│   ├── bookingController.js   # createBooking, getAvailability, getMyBookings, cancelBooking, etc.
│   ├── restaurantController.js# getRestaurants, getRestaurant, createRestaurant, updateRestaurant, deleteRestaurant
│   └── adminController.js     # dashboard stats, all bookings/restaurants/users CRUD
│
├── middleware/
│   ├── authMiddleware.js      # protect, optionalProtect, authorize
│   ├── errorHandler.js        # global error handler
│   ├── notFound.js            # 404 handler
│   └── rateLimiter.js         # apiLimiter, authLimiter, bookingCreateLimiter
│
├── models/
│   ├── User.js                # name, email, password, phone, role, isActive
│   ├── Restaurant.js          # name, cuisine, address, city, openingHours[], capacityPerSlot, isActive
│   └── Booking.js             # restaurant, user, guestName, guestEmail, date, time, partySize, status
│
├── routes/
│   ├── authRoute.js           # /api/auth/*
│   ├── bookingRoutes.js       # /api/bookings/*
│   ├── restaurantRoutes.js    # /api/restaurants/*
│   └── adminRoutes.js         # /api/admin/* (all protected, admin only)
│
├── scripts/
│   └── seed.js                # Seeds sample restaurants + admin user
│
├── services/
│   └── availabilityService.js # checkAvailability, getBookedCovers
│
├── utils/
│   ├── AppError.js            # Custom operational error class
│   ├── asyncHandler.js        # Promise-based error wrapper for controllers
│   ├── bookingAccess.js       # canAccessBooking, assertBookingAccess
│   ├── bookingHelpers.js      # parseDateOnly, isPastDate, isWithinOpeningHours, timeToMinutes
│   └── generateTokenAndSetCookies.js  # JWT sign + cookie set/clear
│
├── .env.example               # Environment variable template
├── package.json
└── server.js                  # App entry point — registers middleware, routes, starts server
```

> **Note:** `backend/middlewares/authMiddleware.js` is a legacy duplicate of `backend/middleware/authMiddleware.js`. The active version is under `middleware/`.

---

## Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/dinebook

CLIENT_URL=http://localhost:5173
NODE_ENV=development

JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRE=7d

# Seed script credentials
ADMIN_EMAIL=admin@dinebook.com
ADMIN_PASSWORD=admin123

API_URL=http://localhost:5000

# Rate limiting (milliseconds window)
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
AUTH_RATE_LIMIT_MAX=15
BOOKING_RATE_LIMIT_MAX=20

# Set to true to disable all rate limiters in development
# DISABLE_RATE_LIMIT=true
```

---

## Getting Started

```bash
# Install dependencies
cd backend
npm install

# Seed the database (creates sample restaurants + admin user)
npm run seed

# Start development server with hot reload
npm run dev

# Start production server
npm start
```

Server runs on `http://localhost:5000` by default.

---

## Database Models

### User

| Field      | Type    | Notes                          |
|------------|---------|--------------------------------|
| name       | String  | Required                       |
| email      | String  | Unique, lowercase              |
| password   | String  | Hashed with bcrypt, select: false |
| phone      | String  | Optional                       |
| role       | String  | `'user'` \| `'admin'`, default `'user'` |
| isActive   | Boolean | Default `true`                 |

**Hooks:** `pre('save')` hashes password when modified.
**Methods:** `comparePassword(candidate)` — bcrypt compare.

---

### Restaurant

| Field              | Type    | Notes                          |
|--------------------|---------|--------------------------------|
| name               | String  | Required                       |
| description        | String  | Optional                       |
| cuisine            | String  | Optional                       |
| address            | String  | Required                       |
| city               | String  | Optional                       |
| phone              | String  | Optional                       |
| imageUrl           | String  | Optional                       |
| capacityPerSlot    | Number  | Default 40, min 1              |
| slotDurationMinutes| Number  | Default 90                     |
| openingHours       | Array   | `[{ day, open, close, closed }]` |
| isActive           | Boolean | Default `true`                 |

**Indexes:** Text index on `name`, `cuisine`, `city`.

---

### Booking

| Field           | Type     | Notes                               |
|-----------------|----------|-------------------------------------|
| restaurant      | ObjectId | Ref: `Restaurant`, required         |
| user            | ObjectId | Ref: `User`, optional (guest booking) |
| guestName       | String   | Required                            |
| guestEmail      | String   | Required, lowercase                 |
| guestPhone      | String   | Optional                            |
| date            | Date     | Required, UTC midnight              |
| time            | String   | Required, format `HH:MM`            |
| partySize       | Number   | 1–50, required                      |
| specialRequests | String   | Max 500 chars                       |
| status          | String   | `pending` \| `confirmed` \| `cancelled` \| `completed`, default `pending` |

**Indexes:** Compound on `(restaurant, date, time, status)`, `(guestEmail, date)`, `(user, date)`.

---

## API Reference

All responses follow this envelope:
```json
{ "success": true/false, "data": ..., "message": "..." }
```

### Health

| Method | Endpoint      | Auth | Description         |
|--------|---------------|------|---------------------|
| GET    | `/api/health` | None | Check server status |

---

### Auth

Base path: `/api/auth`

| Method | Endpoint         | Auth     | Description                        |
|--------|------------------|----------|------------------------------------|
| POST   | `/register`      | None     | Register new user                  |
| POST   | `/login`         | None     | Login, sets JWT cookie             |
| POST   | `/logout`        | None     | Clears JWT cookie                  |
| GET    | `/me`            | Required | Get current user profile           |
| PATCH  | `/me`            | Required | Update name / phone                |
| PATCH  | `/me/password`   | Required | Change password (requires current) |

**Register body:**
```json
{
  "name": "Ali Khan",
  "email": "ali@example.com",
  "password": "secret123",
  "phone": "+92 300 0000000"
}
```

**Login body:**
```json
{ "email": "ali@example.com", "password": "secret123" }
```

**Auth response** (register / login):
```json
{
  "success": true,
  "token": "<jwt>",
  "data": { "_id": "...", "name": "Ali Khan", "email": "...", "role": "user" }
}
```
Token is also set as an HTTP-only cookie named `token`.

---

### Restaurants

Base path: `/api/restaurants`

| Method | Endpoint                          | Auth          | Description                            |
|--------|-----------------------------------|---------------|----------------------------------------|
| GET    | `/`                               | None          | List all active restaurants            |
| GET    | `/:id`                            | None          | Get single restaurant                  |
| GET    | `/:restaurantId/availability`     | None          | Check slot availability                |
| GET    | `/:restaurantId/bookings`         | Admin         | List bookings for a restaurant         |

**Query params for GET `/`:**
- `city` — filter by city (case-insensitive)
- `cuisine` — filter by cuisine (case-insensitive)
- `search` — full-text search on name, cuisine, city

**Availability query params:**
- `date` — `YYYY-MM-DD` (required)
- `time` — `HH:MM` (required)

**Availability response:**
```json
{
  "success": true,
  "data": {
    "restaurantId": "...",
    "date": "2026-07-01T00:00:00.000Z",
    "time": "19:00",
    "capacityPerSlot": 30,
    "bookedCovers": 8,
    "availableCovers": 22
  }
}
```

---

### Bookings

Base path: `/api/bookings`

| Method | Endpoint  | Auth          | Description                                     |
|--------|-----------|---------------|-------------------------------------------------|
| POST   | `/`       | Optional      | Create a booking (guest or logged-in user)      |
| GET    | `/me`     | Required      | Get all bookings for the logged-in user         |
| GET    | `/`       | Required      | Get bookings by email (`?email=` query param)   |
| GET    | `/:id`    | Required      | Get single booking (owner or admin only)        |
| DELETE | `/:id`    | Required      | Cancel a booking (sets status to `cancelled`)   |

**Create booking body:**
```json
{
  "restaurantId": "<id>",
  "guestName": "Ali Khan",
  "guestEmail": "ali@example.com",
  "guestPhone": "+92 300 0000000",
  "date": "2026-07-15",
  "time": "19:00",
  "partySize": 4,
  "specialRequests": "Window seat please"
}
```

When the user is logged in, `guestName` and `guestEmail` are automatically pulled from their account if not provided.

**Business rules:**
- Date must not be in the past
- Time must fall within restaurant's opening hours for that day of the week
- Party size must not exceed remaining capacity for that slot

---

### Admin

Base path: `/api/admin` — **All routes require `admin` role.**

#### Dashboard

| Method | Endpoint              | Description              |
|--------|-----------------------|--------------------------|
| GET    | `/dashboard/stats`    | Aggregate stats overview |

**Response includes:**
- Restaurant counts (total / active)
- User count
- Booking counts (total, today, pending, confirmed, cancelled)
- Covers booked today
- Breakdown by status
- 8 most recent bookings

#### Bookings

| Method | Endpoint                 | Description                     |
|--------|--------------------------|---------------------------------|
| GET    | `/bookings`              | Paginated list with filters     |
| GET    | `/bookings/:id`          | Single booking (full populate)  |
| PATCH  | `/bookings/:id/status`   | Update booking status           |
| DELETE | `/bookings/:id`          | Permanently delete booking      |

**GET `/bookings` query params:**
- `page`, `limit` (default 1, 20; max 100)
- `status` — filter by status
- `date` — filter by date
- `restaurantId` — filter by restaurant
- `search` — search by guest name or email

**PATCH `/bookings/:id/status` body:**
```json
{ "status": "confirmed" }
```
Valid values: `pending`, `confirmed`, `cancelled`, `completed`.
Re-confirming a previously cancelled booking re-checks availability.

#### Restaurants

| Method | Endpoint              | Description                             |
|--------|-----------------------|-----------------------------------------|
| GET    | `/restaurants`        | List all (includes inactive if `?includeInactive=true`) |
| GET    | `/restaurants/:id`    | Get single (includes inactive)          |
| POST   | `/restaurants`        | Create new restaurant                   |
| PATCH  | `/restaurants/:id`    | Update restaurant                       |
| DELETE | `/restaurants/:id`    | Soft-delete (sets `isActive: false`)    |

#### Users

| Method | Endpoint        | Description                               |
|--------|-----------------|-------------------------------------------|
| GET    | `/users`        | Paginated user list (`?role=user\|admin`) |
| GET    | `/users/:id`    | Get single user                           |
| PATCH  | `/users/:id`    | Update name, phone, role, isActive        |
| DELETE | `/users/:id`    | Soft-delete user (`isActive: false`)      |

**Safety guards:**
- Admin cannot deactivate or delete their own account
- Admin cannot downgrade their own role

---

## Middleware

### `protect` (authMiddleware)
Verifies JWT from cookie or `Authorization: Bearer <token>` header. Attaches `req.user`. Returns 401 if missing or invalid.

### `optionalProtect` (authMiddleware)
Same as `protect` but does not block the request if no token is present. Used on `POST /api/bookings` to support both guest and authenticated bookings.

### `authorize(...roles)` (authMiddleware)
Must be called after `protect`. Returns 403 if the user's role is not in the allowed list.

### `errorHandler`
Global Express error handler. Handles:
- `CastError` → 400 (invalid MongoDB ID)
- `ValidationError` → 400 (Mongoose validation)
- `11000` (duplicate key) → 400
- `JsonWebTokenError` / `TokenExpiredError` → 401
- All `AppError` instances use their own `statusCode`
- Unknown errors → 500

Stack trace is included in response only when `NODE_ENV=development`.

### `notFound`
Catches all unmatched routes and returns a 404 JSON response.

### `rateLimiter`
- `apiLimiter` — 100 req/15 min for all `/api/*` routes (skips `/api/health`, `/api/docs`, `/api/auth`)
- `authLimiter` — 15 failed req/15 min for `/api/auth/*` (`skipSuccessfulRequests: true`)
- `bookingCreateLimiter` — 20 req/15 min for `POST /api/bookings`

All limits are configurable via environment variables. Set `DISABLE_RATE_LIMIT=true` to bypass everything in development.

---

## Services & Utilities

### `availabilityService`

```js
checkAvailability(restaurant, date, time, partySize)
// Throws AppError if:
// - Restaurant is closed that day/time
// - partySize > remaining capacity for the slot

getBookedCovers(restaurantId, date, time)
// Returns sum of partySize for all pending/confirmed bookings at that slot
```

### `bookingHelpers`

```js
parseDateOnly(dateInput)   // Parses to UTC midnight Date
isPastDate(date)            // true if date < today UTC
isWithinOpeningHours(restaurant, date, time)  // Checks day schedule
timeToMinutes(time)         // "19:30" → 1170
```

### `bookingAccess`

```js
canAccessBooking(booking, user)   // Admin, owner by userId, or email match
assertBookingAccess(booking, user) // Throws 403 if no access
```

### `AppError`

```js
throw new AppError('message', statusCode)
// statusCode defaults to 400
// isOperational: true — used to distinguish operational vs programming errors
```

### `asyncHandler`

```js
exports.myController = asyncHandler(async (req, res) => { ... })
// Wraps async functions and forwards errors to next()
```

### `generateTokenAndSetCookies`

```js
generateTokenAndSetCookies(res, userId)
// Signs JWT with JWT_SECRET, sets httpOnly cookie
// Cookie is secure + sameSite=none in production

clearAuthCookie(res)
// Sets cookie expiry to epoch 0
```

---

## Error Handling

All controllers use `asyncHandler` — no try/catch needed. Errors are thrown as `AppError` instances and caught by the global `errorHandler`.

**Standard error response:**
```json
{
  "success": false,
  "message": "Error description"
}
```

In `development`, the response also includes `"stack": "..."`.

---

## Rate Limiting

| Limiter               | Window   | Max Requests | Applied To                  |
|-----------------------|----------|--------------|-----------------------------|
| `apiLimiter`          | 15 min   | 100 (prod)   | All `/api/*` except auth    |
| `authLimiter`         | 15 min   | 15 (prod)    | `/api/auth/*` (failed only) |
| `bookingCreateLimiter`| 15 min   | 20 (prod)    | `POST /api/bookings`        |

Development defaults are much higher (1000/100/100). Fully configurable via env vars.

---

## Seeding the Database

```bash
npm run seed
```

The seed script:
1. Connects to MongoDB using `MONGODB_URI`
2. Creates 3 sample restaurants if they don't already exist (safe to re-run)
3. Creates or updates the admin user (email from `ADMIN_EMAIL`, password from `ADMIN_PASSWORD`)
4. Password is properly hashed via the mongoose `pre('save')` hook

Default credentials: `admin@dinebook.com` / `admin123`

---

## API Documentation (Swagger)

Interactive API docs are available at:
```
http://localhost:5000/api/docs
```

Raw OpenAPI JSON spec:
```
http://localhost:5000/api/docs.json
```

The spec is fully inline in `config/swagger.js` — no JSDoc annotations needed.
