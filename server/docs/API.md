# ParkSmart REST API Reference

Base URL: `/api` (e.g. `http://localhost:5000/api`)

---

## Authentication & Authorization

Protected endpoints require a JWT Bearer token in the `Authorization` header:

```http
Authorization: Bearer <token>
```

| Access Level | Description |
| :--- | :--- |
| **Public** | No token required. |
| **Optional Auth** | Token attached if present (`optionalProtect`). |
| **Private** | Valid JWT required (`protect` → `401` if missing/invalid/expired). |
| **Private / Admin** | Valid JWT with `isAdmin: true` (`protect` + `admin` → `403` for non-admin drivers). |

---

## Validation Error Format (Zod)

All request bodies, query parameters, and `:id` ObjectId route parameters are validated with Zod (`validateRequest`). Invalid requests return `400 Bad Request`:

```json
{
  "message": "Invalid vehicle number format",
  "errors": [
    {
      "location": "body",
      "field": "vehicleNumber",
      "message": "Invalid vehicle number format"
    }
  ]
}
```

---

## Pagination Behavior

Collection endpoints (`GET /api/slots`, `GET /api/bookings`, `GET /api/bookings/mybookings`, `GET /api/bookings/pending`, `GET /api/bookings/active`) support optional pagination query parameters:

- `page`: Integer `>= 1` (default: `1`)
- `limit`: Integer `1..100` (default: `20`, capped at `100`)

**Backward compatibility:**
- When **both** `page` and `limit` are omitted, the endpoint returns a plain JSON array (`[...]`).
- When `page` or `limit` is provided, the endpoint returns:

```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 50,
    "totalPages": 3,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

---

## Endpoints

### 1. Health Check
- **`GET /api/health`** *(Public)*
  - Returns `{ status: "OK", dbState, geminiConfigured, timestamp }`.

### 2. Authentication (`/api/auth`) — Rate Limited (20 req / 15 min per IP)
- **`POST /api/auth/register`** *(Public)*
  - **Body:** `{ name (2..100), email, password (6..128), phone (10 digits) }`
  - **201 Created:** `{ _id, name, email, isAdmin, phone, token }`
  - **409 Conflict:** Account with email already exists.
- **`POST /api/auth/login`** *(Public)*
  - **Body:** `{ email, password }`
  - **200 OK:** `{ _id, name, email, isAdmin, phone, token }`
  - **401 Unauthorized:** Invalid email or password.

### 3. Parking Slots (`/api/slots`)
- **`GET /api/slots`** *(Public, Paginated)*
  - **Query:** `?page=1&limit=20` (optional)
  - **200 OK:** Array of slots or `{ data, pagination }`.
- **`POST /api/slots`** *(Private / Admin)*
  - **Body:** `{ slotNumber, floor (1..20), zone, type ("Car" | "Bike") }`
  - **201 Created:** Created slot document.
  - **409 Conflict:** Duplicate `slotNumber`.
- **`PUT /api/slots/:id`** *(Private / Admin)*
  - **Params:** `id` (24-char hex ObjectId)
  - **Body:** `{ status? ("Available" | "Occupied" | "Maintenance"), type? ("Car" | "Bike") }`
  - **200 OK / 404 Not Found**.
- **`DELETE /api/slots/:id`** *(Private / Admin)*
  - **Params:** `id` (24-char hex ObjectId)
  - **200 OK / 404 Not Found / 409 Conflict** (cannot delete an `Occupied` slot).

### 4. Bookings (`/api/bookings`)
- **`POST /api/bookings`** *(Private)*
  - **Body:** `{ slotId (ObjectId), vehicleNumber (2..15 alphanum/dash), vehicleType ("Car" | "Bike"), vehicleModel?, ownerName, phoneNumber, requestedDuration (1..30 days) }`
  - **201 Created:** Populated `Pending` booking with generated `ticketNumber`.
  - **409 Conflict:** Slot unavailable or conflicting `Pending`/`Active` booking exists.
- **`GET /api/bookings/mybookings`** *(Private, Paginated)*
  - Returns only the authenticated user's bookings.
- **`GET /api/bookings`** *(Private / Admin, Paginated)*
  - Returns all bookings across all users.
- **`GET /api/bookings/pending`** *(Private / Admin, Paginated)*
  - Returns all `Pending` bookings.
- **`GET /api/bookings/active`** *(Private / Admin, Paginated)*
  - Returns all `Active` bookings.
- **`GET /api/bookings/stats`** *(Private / Admin)*
  - Returns `{ totalBookings, pendingBookings, activeBookings, completedBookings, rejectedBookings, totalRevenue, todayRevenue }`.
- **`PUT /api/bookings/:id/approve`** *(Private / Admin)*
  - Atomically transitions `Pending` → `Active` and claims the `Available` slot → `Occupied` (auto-rejects if slot claim fails).
- **`PUT /api/bookings/:id/reject`** *(Private / Admin)*
  - **Body:** `{ reason? (max 300 chars) }`
  - Atomically transitions `Pending` → `Rejected`.
- **`PUT /api/bookings/:id/end`** *(Private — Owner or Admin)*
  - Atomically transitions `Active` → `Completed`, calculates final per-day fare (`Car`: ₹50 + ₹10/extra day; `Bike`: ₹20 + ₹5/extra day), and frees the slot → `Available`.
- **`PUT /api/bookings/:id/cancel`** *(Private — Owner or Admin)*
  - Atomically transitions `Pending` → `Cancelled` and releases any slot reservation if no other conflict exists.

### 5. ParkSmart AI (`/api/ai`) — Rate Limited (30 req / 1 min)
- **`POST /api/ai/chat`** *(Optional Auth)*
  - **Body:** `{ message (1..1000 chars), history? (array max 20 items), bookingContext? (sanitized object) }`
  - **200 OK:** `{ success: true, message, bookingIntent }`
  - **400 / 429 / 503 / 504:** Safe error `{ success: false, message }` with no internal stack traces or API keys.
