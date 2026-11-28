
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
Copy-Item .env.example .env
```

Configure the following environment variables:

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

For local development with `prisma migrate dev`, the database
user must be able to create a temporary shadow database.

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

Use pgAdmin or another PostgreSQL client to confirm
that the following tables exist:

- User
- WaterRecord
- _prisma_migrations

## Development

Start the development server:

```bash
npm run dev
```

Default address:

http://localhost:3000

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

Open:

http://localhost:3000/api/health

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

Successful login returns user information and sets the
authentication cookie through the `Set-Cookie` response header.

The JWT is not returned in the JSON response body.

Invalid credentials return HTTP 401.

### Current User

`GET /api/auth/me` requires a valid authentication cookie.

Missing, invalid, or expired authentication tokens return HTTP 401.

Bearer token authentication is not supported.

### Logout

`POST /api/auth/logout` clears the authentication cookie.

Logout removes the cookie from the client but does not revoke
an already issued JWT on the server.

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

Cross-site cookie authentication may also depend on browser
third-party cookie policies.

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

The existing frontend API client uses:

```javascript
credentials: "include"
```

The authentication token must not be stored in localStorage
or sessionStorage.

The browser manages the authentication cookie automatically.

The frontend must not expect a JWT token in the login
response body or send an Authorization Bearer header.

## CORS and Origin Validation

The backend enables credentialed CORS requests from the
frontend origin configured in `CLIENT_URL`.

Example:

```dotenv
CLIENT_URL=http://localhost:5173
```

The Origin validation middleware applies to `/api` routes.

The following methods bypass Origin validation:

- GET
- HEAD
- OPTIONS

All other methods require an Origin header that exactly
matches `CLIENT_URL`.

Missing or incorrect Origin headers return:

```json
{
  "message": "Forbidden origin"
}
```

Expected HTTP status: `403 Forbidden`.

When testing POST, PATCH, or DELETE requests using Postman
or other non-browser HTTP clients, explicitly provide the
configured Origin header.

## API Documentation

Swagger UI:

http://localhost:3000/api/docs

The documentation provides API endpoints, request schemas,
response descriptions, and authentication requirements.

Requests made from Swagger UI may be rejected by Origin
validation if Swagger is hosted on a different origin
from the configured frontend.

Use the frontend application or an HTTP client with the
correct Origin header for authentication testing.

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
│   │   └── auth.controller.ts
│   ├── docs/
│   │   └── swagger.ts
│   ├── middlewares/
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   └── origin.middleware.ts
│   ├── routes/
│   │   └── auth.routes.ts
│   ├── validators/
│   │   └── auth.validator.ts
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
- Request validation with Zod
- Centralized environment validation
- Credentialed CORS configuration
- Origin validation for state-changing requests
- Centralized error handling
- Sensitive configuration stored in environment variables

## Known Security Issues

The Prisma dependency chain currently includes a vulnerable
version of the `effect` package.

Advisory: GHSA-7589-6fvf-x4pw.

The issue is tracked in GitHub Issue #35.

https://github.com/imukhametov-ui/WaterTracker/issues/35

Run the dependency audit using:

```bash
npm audit
```

Do not run `npm audit fix --force` without reviewing the
proposed dependency changes, as this may introduce breaking
changes or downgrade Prisma.

The vulnerability must be resolved before the production release.
