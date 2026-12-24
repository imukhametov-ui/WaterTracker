# WaterTracker — User Profile API Test Cases

## 1. General Information

- Project: WaterTracker
- Issue: #41 — User profile, avatar and daily water norm API
- Branch: feature/backend-user-profile
- Test type: Functional, Integration, Security, Regression
- Tool: Postman Collection Runner
- Environment: Local development
- Base URL: http://localhost:3000/api

## 2. Preconditions

- Backend server is running.
- PostgreSQL database is available.
- All Prisma migrations are applied.
- Cloudinary credentials are configured.
- Postman environment WaterTracker Local is selected.
- Postman working directory points to the backend directory.
- Test files are available in qa/fixtures/.
- Cookie handling is enabled.
- Requests are executed sequentially.

## 3. Test Cases

| ID | Test scenario | Expected result |
|---|---|---|
| UP-001 | Clear previous session | HTTP 200 |
| UP-002 | Anonymous GET profile | HTTP 401 |
| UP-003 | Anonymous PATCH profile | HTTP 401 |
| UP-004 | Anonymous password change | HTTP 401 |
| UP-005 | Anonymous daily norm update | HTTP 401 |
| UP-006 | Anonymous avatar upload | HTTP 401 |
| UP-007 | Register with short password | HTTP 400 |
| UP-008 | Register with long password | HTTP 400 |
| UP-009 | Register QA user | HTTP 201 |
| UP-010 | Register duplicate email | HTTP 409 |
| UP-011 | Login | HTTP 200; access JWT returned; HttpOnly refresh cookie created |
| UP-012 | Retrieve default profile | HTTP 200; norm 2000 ml; no passwordHash or avatarPublicId |
| UP-013 | Update profile | HTTP 200; updated name |
| UP-014 | Invalid gender | HTTP 400 |
| UP-015 | Empty profile update | HTTP 400 |
| UP-016 | Update forbidden field | HTTP 400 |
| UP-017 | Request without Origin | HTTP 403 |
| UP-018 | Incorrect current password | HTTP 400 |
| UP-019 | Password confirmation mismatch | HTTP 400 |
| UP-020 | Change password | HTTP 200 |
| UP-021 | Logout | HTTP 200 |
| UP-022 | Login with old password | HTTP 401 |
| UP-023 | Login with new password | HTTP 200 |
| UP-024 | Update daily water norm | HTTP 200; norm 2500 ml |
| UP-025 | Daily norm equal to zero | HTTP 400 |
| UP-026 | Daily norm above 15000 ml | HTTP 400 |
| UP-027 | Fractional daily norm | HTTP 400 |
| UP-028 | Missing avatar file | HTTP 400 |
| UP-029 | Upload valid PNG avatar | HTTP 200; HTTPS avatar URL |
| UP-030 | Replace avatar with JPEG | HTTP 200; HTTPS URL differs from previous avatar URL |
| UP-031 | Upload corrupted image | HTTP 400 |
| UP-032 | Upload oversized image | HTTP 400 |
| UP-033 | Upload unsupported file | HTTP 400 |
| UP-034 | Retrieve persisted profile | HTTP 200; saved name, norm and avatar URL |
| UP-035 | Water records regression | HTTP 200 |
| UP-036 | Final logout | HTTP 200 |
| UP-037 | Access profile after logout | HTTP 401 |

## 4. Avatar Test Fixtures

| File | Purpose | Size |
|---|---|---:|
| avatar-blue.png | Initial valid avatar | 1011 bytes |
| avatar-green.jpg | Replacement avatar | 2228 bytes |
| invalid.png | Corrupted image | 21 bytes |
| oversized.png | File exceeding 5 MiB | 5243891 bytes |
| unsupported.txt | Unsupported file format | 25 bytes |

## 5. Additional Manual Verification

| ID | Test scenario | Expected result |
|---|---|---|
| UP-M001 | Verify avatar in Cloudinary Media Library | Uploaded avatar is present |
| UP-M002 | Verify previous avatar removal | Only the replacement avatar remains in the avatar folder |

## 6. Acceptance Criteria

- All 37 HTTP requests are executed.
- All 50 Postman assertions pass in the updated JWT collection.
- No failed or skipped assertions.
- No collection execution errors.
- Private endpoints reject unauthenticated requests.
- Invalid profile, password, daily norm and avatar data are rejected.
- Profile responses do not expose password hashes or internal avatar identifiers.
- Updated profile data is persisted.
- Avatar replacement does not leave the previous test image in Cloudinary.
- Existing water records retrieval remains functional.

## 7. Test Scope Limitations

- Tests are executed against the local backend.
- Production deployment requires separate verification.
- Frontend profile integration is outside the scope of this collection.
- Concurrent avatar replacement and external storage failure scenarios are not covered.
- Valid WebP input is not explicitly tested by this collection.
- Postman assertion success rate does not represent source code coverage.
- Full automated code coverage is evaluated separately.
## 8. Test Fixture Preparation

Before running the Postman collection, execute the following
command from the backend directory:

```powershell
pwsh -NoProfile -File qa/generate-fixtures.ps1
```

The script generates oversized.png (5243891 bytes).

The oversized fixture and fixture ZIP archive are excluded
from Git. The four small test fixtures are version-controlled.

Set the Postman working directory to the backend directory.
