# WaterTracker Backend

REST API for the WaterTracker application.

## Tech Stack

- Node.js
- Express 5
- TypeScript
- PostgreSQL
- Prisma ORM 7
- JWT authentication with HttpOnly cookies
- Cookie Parser
- bcrypt
- Zod
- Swagger / OpenAPI
- Vitest and Supertest

## Requirements

- Node.js 22.12+ (Node.js 24 LTS recommended)
- npm
- PostgreSQL server
- PostgreSQL database and dedicated database user

Check installed versions:

```bash
node -v
npm -v
```

## Installation

From the project root:

```bash
cd backend
npm ci
```

## Environment Configuration

Create a local `.env` file from the provided template if it does not already exist.

From the `backend` directory, run in PowerShell:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

| Variable | Description | Example |
|---|---|---|
| `PORT` | Backend HTTP port | `3000` |
| `NODE_ENV` | Runtime environment | `development` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://USER:PASSWORD@localhost:5432/watertracker` |
| `JWT_SECRET` | Secret used to sign JWT tokens | Generate a secure random value |
| `CLIENT_URL` | Allowed frontend origin for CORS and Origin validation | `http://localhost:5173` |

Generate a secure JWT secret using Windows PowerShell:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$secret = [BitConverter]::ToString($bytes).Replace("-", "").ToLower()
$rng.Dispose()
Set-Clipboard -Value $secret
```

Paste the generated value into `JWT_SECRET` in `.env`.

The backend validates required environment variables at startup.
Missing required values prevent the server from starting.

Never commit `.env`, database passwords, or JWT secrets to Git.

## Database Setup (PostgreSQL + Prisma 7)

The backend uses PostgreSQL with Prisma ORM.

### 1. Prepare PostgreSQL

Install PostgreSQL and ensure the database server is running.

Create a database and a dedicated user:

```sql
CREATE USER watertracker_user WITH PASSWORD 'your_secure_password';
CREATE DATABASE watertracker OWNER watertracker_user;
```

For local development with `prisma migrate dev`, the database user must be able to create a temporary shadow database.

Grant `CREATEDB` to the development user if necessary:

```sql
ALTER USER watertracker_user CREATEDB;
```

Do not grant superuser privileges.

### 2. Configure DATABASE_URL

In `backend/.env`, set:

```dotenv
DATABASE_URL=postgresql://watertracker_user:YOUR_PASSWORD@localhost:5432/watertracker
```

Replace `YOUR_PASSWORD` with your actual PostgreSQL password.

### 3. Validate Prisma Schema

```bash
npx prisma validate --config prisma7.config.ts
```

### 4. Apply Database Migrations

For local development:

```bash
npx prisma migrate dev --config prisma7.config.ts
```

For deployment:

```bash
npx prisma migrate deploy --config prisma7.config.ts
```

### 5. Generate Prisma Client

```bash
npx prisma generate --config prisma7.config.ts
```

### 6. Verify Database

Use pgAdmin or another PostgreSQL client to confirm that the following tables exist:

- User
- WaterRecord
- _prisma_migrations

## Development

Start the development server:

```bash
npm run dev
```

Default address: http://localhost:3000

## Production Build

Compile TypeScript:

```bash
npm run build
```

Start the compiled application:

```bash
npm start
```

## TypeScript Check

```bash
npm run typecheck
```

## Automated Tests

Run automated backend tests:

```bash
npm test
```

Tests use Vitest and Supertest.

The Health Check tests verify:

- HTTP 200 response
- Expected JSON response body
- Content-Type: application/json
- Access without authentication

## Health Check

Open: http://localhost:3000/api/health

Expected JSON response:

```json
{
  "status": "ok",
  "service": "WaterTracker API"
}
```

Expected HTTP status: `200 OK`.

The endpoint is public and does not require authentication.

## Authentication API

| Method | Endpoint | Description | Success status |
|---|---|---|---|
| POST | `/api/auth/register` | Register a new user | 201 |
| POST | `/api/auth/login` | Authenticate a user and set an HttpOnly cookie | 200 |
| GET | `/api/auth/me` | Get the current authenticated user | 200 |
| POST | `/api/auth/logout` | Clear the authentication cookie | 200 |

### Registration

Registration requires a name, email, and password.

Example request body:

```json
{
  "name": "Test User",
  "email": "test@example.com",
  "password": "Test123456!"
}
```

Registration does not automatically authenticate the user.
An existing email address returns HTTP 409.

### Login

Example request body:

```json
{
  "email": "test@example.com",
  "password": "Test123456!"
}
```

Successful login returns user information and sets the authentication cookie through the `Set-Cookie` response header.

The JWT is not returned in the JSON response body.
Invalid credentials return HTTP 401.

### Current User

`GET /api/auth/me` requires a valid authentication cookie.
Missing, invalid, or expired authentication tokens return HTTP 401.
Bearer token authentication is not supported.

### Logout

`POST /api/auth/logout` clears the authentication cookie.
Logout removes the cookie from the client but does not revoke an already issued JWT on the server.

### Cookie Configuration

Authentication uses the `watertracker_token` cookie.

| Attribute | Development | Production |
|---|---|---|
| HttpOnly | true | true |
| Secure | false | true |
| SameSite | Lax | None |
| Path | / | / |
| MaxAge | 3600000 ms | 3600000 ms |

JWT tokens are signed using HS256 and expire after one hour.
Production authentication requires HTTPS.
Cross-site cookie authentication may also depend on browser third-party cookie policies.

## Water Records API

All water record endpoints require a valid authentication cookie. Amounts are expressed in milliliters (ml).

| Method | Endpoint | Description | Success status |
|---|---|---|---|
| POST | `/api/water-records` | Create a water consumption record | 201 |
| GET | `/api/water-records` | Get the authenticated user's water consumption history | 200 |
| GET | `/api/water-records/today` | Get the authenticated user's daily total in UTC | 200 |
| PATCH | `/api/water-records/:id` | Update an owned record | 200 |
| DELETE | `/api/water-records/:id` | Delete an owned record | 200 |

### Create a Record

`POST /api/water-records`

Example request body:

```json
{
  "amount": 250
}
```

Example response (`201 Created`):

```json
{
  "message": "Water record created successfully",
  "waterRecord": {
    "id": "528e90d3-a0e9-4204-8fff-108425dbdf21",
    "userId": "6948dc70-de21-49e2-8fab-eed9fdf003fa",
    "amount": 250,
    "createdAt": "2026-11-28T18:22:16.319Z"
  }
}
```

The server assigns the record ID, owner and creation timestamp. The frontend does not need to provide these fields.

### Get Water Consumption History

`GET /api/water-records`

Returns only records belonging to the authenticated user, ordered by creation time (newest first).

Example response (`200 OK`):

```json
{
  "waterRecords": [
    {
      "id": "528e90d3-a0e9-4204-8fff-108425dbdf21",
      "userId": "6948dc70-de21-49e2-8fab-eed9fdf003fa",
      "amount": 250,
      "createdAt": "2026-11-28T18:22:16.319Z"
    }
  ]
}
```

If the user has no records, the API returns `{"waterRecords":[]}` with HTTP 200.

### Get Today's Total

`GET /api/water-records/today`

Example response (`200 OK`):

```json
{
  "date": "2026-11-28",
  "totalAmount": 550
}
```

The total includes only records owned by the authenticated user and created during the current UTC calendar day, from midnight inclusive to the next midnight exclusive. If no records exist for that day, `totalAmount` is `0`.

The current implementation uses UTC, not the user's local time zone. Monthly aggregation is not provided by this endpoint.

### Update a Record

`PATCH /api/water-records/:id`

Replace `:id` with the record ID.

Example request body:

```json
{
  "amount": 400
}
```

Example response (`200 OK`):

```json
{
  "message": "Water record updated successfully",
  "waterRecord": {
    "id": "528e90d3-a0e9-4204-8fff-108425dbdf21",
    "userId": "6948dc70-de21-49e2-8fab-eed9fdf003fa",
    "amount": 400,
    "createdAt": "2026-11-28T18:22:16.319Z"
  }
}
```

Only the amount is updated. The record ID, owner and creation timestamp remain unchanged.

### Delete a Record

`DELETE /api/water-records/:id`

No request body is required.

Example response (`200 OK`):

```json
{
  "message": "Water record deleted successfully"
}
```

### Validation and Error Responses

For POST and PATCH, `amount` is required and must be a positive integer represented as a JSON number. Zero, negative values, fractional values, strings and missing amounts are rejected.

Example validation error (`400 Bad Request`):

```json
{
  "message": "Invalid water record data",
  "errors": {
    "formErrors": [],
    "fieldErrors": {
      "amount": ["Amount must be greater than zero"]
    }
  }
}
```

| HTTP status | Meaning |
|---|---|
| 400 | Invalid request data |
| 401 | Missing, invalid or expired authentication token |
| 403 | Missing or forbidden Origin on state-changing requests |
| 404 | Record not found or not owned by the authenticated user (PATCH and DELETE) |
| 500 | Internal server error |

### Ownership and Data Isolation

The backend derives the user ID from the verified authentication token. History queries and daily totals are filtered by that user ID. Update and delete operations are restricted to records owned by the authenticated user.

Attempts to update or delete another user's record return HTTP 404 with `{"message":"Water record not found"}`. The response does not disclose whether the record belongs to another user.

## Frontend Integration

The frontend must include credentials in API requests.

Example using Fetch API:

```javascript
fetch(`${API_URL}/api/auth/me`, {
  method: "GET",
  credentials: "include"
});
```

In this example, `API_URL` is the backend base URL without `/api`.

Example of creating a water record:

```javascript
fetch(`${API_URL}/api/water-records`, {
  method: "POST",
  credentials: "include",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ amount: 250 })
});
```

The existing frontend API client uses `credentials: "include"`.

The authentication token must not be stored in localStorage or sessionStorage.
The browser manages the authentication cookie automatically.
The frontend must not expect a JWT token in the login response body or send an Authorization Bearer header.

Refresh the relevant history and daily total after successful create, update or delete operations. Handle unsuccessful HTTP responses in the frontend.

## CORS and Origin Validation

The backend enables credentialed CORS requests from the frontend origin configured in `CLIENT_URL`.

Example:

```dotenv
CLIENT_URL=http://localhost:5173
```

The Origin validation middleware applies to `/api` routes.

The following methods bypass Origin validation:

- GET
- HEAD
- OPTIONS

All other methods require an Origin header that exactly matches `CLIENT_URL`.

Missing or incorrect Origin headers return:

```json
{
  "message": "Forbidden origin"
}
```

Expected HTTP status: `403 Forbidden`.

When testing POST, PATCH, or DELETE requests using Postman or other non-browser HTTP clients, explicitly provide the configured Origin header.

## API Documentation

Swagger UI: http://localhost:3000/api/docs

The documentation provides API endpoints, request schemas, response descriptions, and authentication requirements.
The OpenAPI server URL is relative (`/`), so requests target the current API server.

Requests made from Swagger UI may be rejected by Origin validation if Swagger is hosted on a different origin from the configured frontend.

Use the frontend application or an HTTP client with the correct Origin header for authentication and water record testing.

## Manual Functional Testing

Water Records API regression testing after integration with cookie authentication was performed locally on 2026-11-28 using PowerShell and two test accounts.

| # | Scenario | Observed result | Status |
|---|---|---|---|
| 1 | Cookie authentication | Login 200; HttpOnly cookie issued | PASS |
| 2 | Get user records | 200; historical record returned, excluded from today's total | PASS |
| 3 | Create records | 201 for 250 ml and 300 ml | PASS |
| 4 | Get daily total | 200; 550 ml | PASS |
| 5 | Update record | 200; daily total increased to 700 ml | PASS |
| 6 | Delete record | 200; daily total decreased to 400 ml | PASS |
| 7 | Invalid input | Five invalid POST bodies returned 400; total unchanged | PASS |
| 8 | Unauthenticated access | All five water record endpoints returned 401 | PASS |
| 9 | Origin protection | POST with missing or forbidden Origin returned 403; total unchanged | PASS |
| 10 | User data isolation | Second user received no records and a zero total; foreign PATCH and DELETE returned 404; owner's records unchanged | PASS |

Result: 10/10 planned manual scenarios passed. These are manual regression results, not automated Water Records tests. Production browser integration has not been verified by these tests.

## Project Structure

```text
backend/
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── src/
│   ├── config/
│   │   ├── auth-cookie.ts
│   │   ├── env.ts
│   │   └── prisma.ts
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   └── water-record.controller.ts
│   ├── docs/
│   │   └── swagger.ts
│   ├── middlewares/
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   └── origin.middleware.ts
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   └── water-record.routes.ts
│   ├── validators/
│   │   ├── auth.validator.ts
│   │   └── water-record.validator.ts
│   ├── app.ts
│   └── server.ts
├── tests/
│   └── health.test.ts
├── .env.example
├── prisma7.config.ts
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

## Security

- Password hashing with bcrypt (12 rounds)
- JWT authentication using HS256
- HttpOnly authentication cookies
- Secure cookies in production
- Environment-specific SameSite configuration
- Protected API endpoints
- User-scoped water record queries and ownership checks
- Request validation with Zod
- Centralized environment validation
- Credentialed CORS configuration
- Origin validation for state-changing requests
- Centralized error handling
- Sensitive configuration stored in environment variables

## Dependency Security and Audit

Dependency security remediation was performed on 2026-12-06
as part of GitHub Issue #35.

https://github.com/imukhametov-ui/WaterTracker/issues/35

### Resolved Dependency Vulnerabilities

| Package | Previous version | Updated version |
|---|---|---|
| effect | 3.20.0 | 3.22.6 |
| cross-spawn | 7.0.6 | 7.1.2 |

The `effect` dependency is updated through a targeted npm
override for `@prisma/config`.

The `cross-spawn` dependency is updated through the lockfile.

Prisma ORM and Prisma Client remain at version 7.10.1.

No forced dependency upgrades or Prisma downgrades were required.

### Verification Results (2026-12-06)

| Verification | Result |
|---|---|
| Clean dependency installation (npm ci) | PASS |
| Prisma schema validation | PASS |
| Prisma Client generation | PASS |
| Database connectivity and migration status | PASS |
| Automated health endpoint tests | 2/2 PASS |
| TypeScript check | PASS |
| Production build | PASS |
| Login and HttpOnly cookie authentication | PASS |
| Authenticated and unauthenticated access | PASS |
| Forbidden Origin protection | PASS |
| Water Records CRUD operations | PASS |
| Daily water consumption calculation | PASS |
| User data isolation | PASS |
| Logout and cookie removal | PASS |
| Access after logout | 401 - PASS |
| npm audit | 0 vulnerabilities |
| npm audit --omit=dev | 0 vulnerabilities |

All dependency-related acceptance criteria were satisfied
within the scope of the performed local tests.

The Water Records and authentication regression checks
were performed manually using PowerShell and two test accounts.

Production deployment and browser integration were not
verified by these tests.

### Ongoing Dependency Monitoring

Run dependency audits regularly:

```bash
npm audit
npm audit --omit=dev

```

Do not run npm audit fix --force without reviewing the
proposed dependency changes, as this may introduce breaking
changes or downgrade Prisma.

Review the temporary dependency override when Prisma
releases a compatible upstream dependency update.

Audit results reflect the advisories available at the
time of verification and do not guarantee the absence
of all security vulnerabilities.
