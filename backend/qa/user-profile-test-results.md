# WaterTracker — User Profile API Test Results

## 1. General Information

- Project: WaterTracker
- Issue: #41
- Branch: feature/backend-user-profile
- Test date: December 17, 2026
- Environment: Local development
- Tool: Postman Collection Runner
- Database: PostgreSQL
- Avatar storage: Cloudinary

## 2. Execution Summary

| Metric | Result |
|---|---:|
| HTTP requests | 37 |
| Total assertions | 44 |
| Passed assertions | 44 |
| Failed assertions | 0 |
| Skipped assertions | 0 |
| Execution errors | 0 |
| Assertion success rate | 100% |
| Iterations | 1 |
| Execution duration | 7.510 s |
| Average response time | 140 ms |

**Overall result: PASS**

## 3. Functional Test Results

| Functionality | Status |
|---|---|
| Unauthorized access restrictions | PASS |
| Registration password validation | PASS |
| Duplicate email registration | PASS |
| User authentication | PASS |
| Default user profile retrieval | PASS |
| Default daily norm of 2000 ml | PASS |
| Profile update | PASS |
| Profile input validation | PASS |
| Forbidden field protection | PASS |
| Origin protection | PASS |
| Current password verification | PASS |
| Password confirmation validation | PASS |
| Password change | PASS |
| Old password rejection | PASS |
| Authentication with new password | PASS |
| Daily water norm update | PASS |
| Daily water norm validation | PASS |
| Missing avatar rejection | PASS |
| PNG avatar upload | PASS |
| JPEG avatar replacement | PASS |
| Corrupted image rejection | PASS |
| Oversized image rejection | PASS |
| Unsupported file rejection | PASS |
| HTTPS avatar URL | PASS |
| Profile data persistence | PASS |
| Sensitive profile field protection | PASS |
| Water records retrieval regression | PASS |
| Logout and session termination | PASS |

## 4. Cloudinary Verification

Additional manual verification was performed using Cloudinary Media Library.

| Verification | Result |
|---|---|
| Avatar storage in Cloudinary | PASS |
| WaterTracker avatar folder | PASS |
| Replacement avatar present | PASS |
| Previous test avatar absent | PASS |
| Number of assets in avatar folder | 1 |
| Final avatar storage size | 198 bytes |

The final green avatar was successfully stored in the watertracker/avatars folder.

## 5. Defects and Resolved Issues

During the initial Postman execution, avatar upload tests failed because the local test fixture path was incorrectly resolved.

Observed errors:

- HTTP 400: Avatar file is required.
- ENOENT: Test fixture file not found.
- Post-response script error caused by the missing user object in an unsuccessful API response.

The Postman working directory and test fixture configuration were corrected.

A subsequent complete collection run passed all 44 assertions without execution errors.

No unresolved defects were identified within the executed test scope.

## 6. Limitations

- Testing was performed in the local development environment.
- Production deployment of Issue #41 requires separate verification.
- Frontend profile and avatar integration requires separate testing.
- Concurrent avatar updates are not covered.
- Cloudinary service failure scenarios are not covered.
- Valid WebP uploads are not explicitly tested.
- Password changes do not verify revocation of previously issued JWTs.
- The 100% Postman assertion success rate does not represent source code coverage.
- Automated source code coverage of at least 70% will be evaluated separately.

## 7. Conclusion

All 44 Postman assertions passed successfully across 37 HTTP requests.

The User Profile API passed the implemented functional, integration, validation, authentication and access control tests.

Avatar upload, replacement and persistent cloud storage were successfully verified.

Existing water records retrieval remains functional.

The backend functionality implemented for Issue #41 is ready for final build verification, code review and pull request preparation.
## 8. Final Regression Run

- Date: December 17, 2026, 12:39
- Collection: WaterTracker-UserProfile-v2
- HTTP requests: 37
- Passed assertions: 44/44
- Failed assertions: 0
- Skipped assertions: 0
- Execution errors: 0
- Duration: 7.010 s
- Average response time: 122 ms

The updated avatar test scripts and generated oversized
fixture were successfully verified.

Additional manual verification confirmed:

- HTTP 400 Bad Request
- Message: Avatar must not exceed 5 MB
- Oversized fixture size: 5243891 bytes
- Profile data and avatar URL persisted after re-login.

Final regression result: PASS.

## 9. JWT Regression Run — December 24, 2026

- Branch: feature/jwt-token-refresh
- HTTP requests: 37
- Total assertions: 50
- Passed assertions: 50
- Failed assertions: 0
- Skipped assertions: 0
- Execution errors: 0
- Assertion success rate: 100%

The User Profile collection was updated for Bearer
access JWT authentication and HttpOnly refresh cookies.

All implemented User Profile API regression checks passed.

Backend source code coverage is now evaluated separately
with Vitest and V8 Coverage.

- Automated backend tests: 91/91.
- Backend line coverage: 99.02%.
- Required coverage: 70%.

Production verification remains pending.

Overall regression result: PASS.
