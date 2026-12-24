# WaterTracker — Backend API Test Cases

## General Information

- Project: WaterTracker
- Related Issue: #8
- Tester: Ihor Mukhametov
- Testing type: Functional, API, Security, Regression
- Tools: Postman, PowerShell, Vitest, Supertest
- Environment: Local development

## Test Environment

- Backend: http://localhost:3000
- Frontend origin: http://localhost:5173
- Database: PostgreSQL
- Authentication: Bearer access JWT and HttpOnly refresh JWT cookie
- API documentation: http://localhost:3000/api/docs

## Preconditions

- PostgreSQL is running.
- Backend server is running.
- Database migrations are applied.
- Two separate test accounts are available.
- Test requests use the allowed Origin header.
- Postman cookie management is enabled.
- Test records are removed after execution.

## Test Cases

| ID | Test scenario | Test action | Expected result | Priority |
|---|---|---|---|---|
| TC-001 | Health check | GET /api/health without authentication | 200 OK; service status is ok | High |
| TC-002 | Successful registration | POST /api/auth/register with valid unique user data | 201 Created; user returned without password hash | Critical |
| TC-003 | Duplicate registration | Register an existing email | 409 Conflict | High |
| TC-004 | Invalid registration | Register with missing required fields | 400 Bad Request | High |
| TC-005 | Successful login | POST /api/auth/login with valid credentials | 200 OK; user and access JWT returned; HttpOnly refresh cookie created | Critical |
| TC-006 | Incorrect password | Login with valid email and incorrect password | 401 Unauthorized | High |
| TC-007 | Unknown user | Login with an unregistered email | 401 Unauthorized | High |
| TC-008 | Authenticated session | GET /api/auth/me with valid Bearer access JWT | 200 OK; current user returned | Critical |
| TC-009 | Unauthorized access | GET /api/auth/me and protected Water Records endpoints without access JWT | 401 Unauthorized | Critical |
| TC-010 | Logout | POST /api/auth/logout, then GET /api/auth/me | 200 OK on logout; refresh cookie cleared; session revoked; 401 on subsequent request | Critical |
| TC-011 | Create water record | POST /api/water-records with amount 250 | 201 Created; record contains amount 250 | Critical |
| TC-012 | Read water records | GET /api/water-records | 200 OK; current user's records returned | Critical |
| TC-013 | Update water record | PATCH /api/water-records/:id with amount 350 | 200 OK; amount updated to 350 | High |
| TC-014 | Delete water record | DELETE /api/water-records/:id | 200 OK; record removed from subsequent results | High |
| TC-015 | Daily consumption | Create, update and delete records; GET /api/water-records/today after each operation | 200 OK; daily total reflects all changes | Critical |
| TC-016 | Invalid water amount | Create records with 0, -100, 12.5 or string values | 400 Bad Request; no records created | High |
| TC-017 | Missing water amount | Create a record with an empty JSON body | 400 Bad Request | High |
| TC-018 | User data isolation | Login as a second user and request water records | 200 OK; first user's records are not returned | Critical |
| TC-019 | Unauthorized modification | Attempt to update and delete the first user's record using the second user's session | 404 Not Found; original record remains unchanged | Critical |
| TC-020 | Origin protection | Send POST requests with an invalid or missing Origin header | 403 Forbidden; no unauthorized changes | Critical |

## Test Coverage

| Category | Test cases |
|---|---:|
| Health Check | 1 |
| Registration | 3 |
| Login | 3 |
| Session and Logout | 3 |
| Water Records CRUD | 4 |
| Daily Consumption | 1 |
| Input Validation | 2 |
| User Data Isolation | 2 |
| Origin Protection | 1 |
| Total | 20 |

## Test Execution Status

- PASS — Actual result matches expected result.
- FAIL — Actual result differs from expected result.
- BLOCKED — Test cannot be executed due to a dependency.
- NOT RUN — Test has not been executed.

Execution results are documented in test-results.md.

## Scope and Limitations

- Testing covers the implemented Backend MVP functionality.
- Frontend integration and responsive layout testing
  are tracked separately under Issue #8.
- Production deployment testing is outside the current scope.
- Performance and load testing are not included.
- Daily consumption calculations use UTC day boundaries.
- This test suite does not require database schema changes.

## JWT Authentication Regression — December 24, 2026

| ID | Test scenario | Expected result |
|---|---|---|
| JWT-001 | Login with valid credentials | Access JWT returned in JSON; refresh JWT in HttpOnly cookie |
| JWT-002 | Protected request with access JWT | HTTP 200 |
| JWT-003 | Protected request without access JWT | HTTP 401 |
| JWT-004 | Invalid access JWT | HTTP 401 |
| JWT-005 | Refresh JWT used as access JWT | HTTP 401 |
| JWT-006 | Refresh request without cookie | HTTP 401 |
| JWT-007 | Invalid refresh JWT | HTTP 401 |
| JWT-008 | Access JWT used as refresh JWT | HTTP 401 |
| JWT-009 | Refresh request from invalid Origin | HTTP 403 |
| JWT-010 | Valid session renewal | New access and refresh tokens issued |
| JWT-011 | Replay of previous refresh JWT | HTTP 401 |
| JWT-012 | Logout | Session revoked and refresh cookie cleared |
| JWT-013 | Revoked access JWT | HTTP 401 |
| JWT-014 | Revoked refresh JWT | HTTP 401 |
| JWT-015 | Login after logout | New authenticated session |

### Authentication configuration

- Access token lifetime: 15 minutes.
- Refresh session lifetime: 7 days from login.
- Frontend access token storage: localStorage.
- Refresh token storage: HttpOnly cookie.
- Protected API requests: Authorization Bearer header.
- Refresh token rotation and server-side session revocation.
- Automated JWT collection: WaterTracker-JWT.postman_collection.json.
