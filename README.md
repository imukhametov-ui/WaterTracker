# WaterTracker

WaterTracker is a web application for tracking daily water consumption.

The project is developed as a team-based full-stack application using GitHub Flow, GitHub Issues, GitHub Projects, and Pull Requests.

## Project Goal

Develop a working MVP that allows users to track their water intake, manage personal records, and monitor daily hydration progress.

The final application will be deployed online and presented as a working MVP.

## Team

| Member | Role | Responsibilities |
|---|---|---|
| Ihor Mukhametov | Team Lead / Backend Developer | Architecture, backend, database, API, GitHub Projects, integration |
| Yelyzaveta Biriukova  | Frontend Developer | React components, UI, styling, frontend integration |
| Both developers | QA / Code Review | Testing, bug fixing, Pull Request reviews |

All team members participate in development, task planning, and code review.

## Tech Stack

### Frontend
- React
- TypeScript
- Vite
- React Router
- CSS Modules
- Redux Toolkit
- React Hooks

### Backend
- Node.js
- TypeScript
- Express
- PostgreSQL
- Prisma
- JWT access and refresh token authentication
- bcrypt
- Zod validation
- Cloudinary avatar storage
- Swagger / OpenAPI

### Infrastructure
- Frontend: Vercel
- Backend: Render
- Database: Neon PostgreSQL
- Version Control: Git / GitHub
- Project Management: GitHub Projects
- CI/CD: GitHub Actions (planned)

See [TECH.md](TECH.md) for detailed technology choices and explanations.

## Project Structure

```text
WaterTracker/
├── frontend/
│   └── .gitkeep
├── backend/
│   └── .gitkeep
├── README.md
├── TECH.md
└── .gitignore
```

Frontend and backend are independent applications with separate dependencies and configuration.

## Core MVP Features

- User registration and login
- Personal water consumption records
- Add, edit, and delete water intake records
- Daily water consumption tracking
- Daily progress visualization
- User-specific data access

The final scope will follow the approved project requirements.
## Authentication

- Access JWT: 15 minutes.
- Refresh session: 7 days from login.
- Access token stored in localStorage.
- Refresh token stored in an HttpOnly cookie.
- Automatic token renewal.
- Refresh token rotation.
- Server-side session revocation on logout.

## API Documentation

Local Swagger UI:
http://localhost:3000/api/docs/

API documentation is also accessible from
the authenticated user menu in the application.

## Testing and Quality Assurance

| Metric | Result |
|---|---:|
| Postman requests | 135 |
| Passed Postman assertions | 206/206 |
| Passed Vitest tests | 91/91 |
| Statement coverage | 99.02% |
| Branch coverage | 97.87% |
| Function coverage | 97.72% |
| Line coverage | 99.02% |
| Minimum required coverage | 70% |
| npm audit reported vulnerabilities | 0 |

Local regression verified on December 24, 2026.

Run backend tests:

    cd backend
    npm test
    npm run test:coverage

The HTML coverage report is generated at
backend/coverage/index.html.

Detailed QA documentation:
- [Backend test cases](backend/qa/test-cases.md)
- [Backend test results](backend/qa/test-results.md)
- [User Profile test cases](backend/qa/user-profile-test-cases.md)
- [User Profile test results](backend/qa/user-profile-test-results.md)
## Team Workflow

We use GitHub Flow:

1. Create a GitHub Issue for each task.
2. Assign the issue to a team member.
3. Track progress in GitHub Projects.
4. Create a separate feature or fix branch.
5. Implement and test changes.
6. Open a Pull Request.
7. Complete Code Review and obtain at least one approval.
8. Merge approved changes into `main`.

Direct pushes to `main` are prohibited by the team workflow.

### Branch Naming

- `feature/issue-number-description`
- `fix/issue-number-description`
- `docs/issue-number-description`

### GitHub Projects Statuses

- Todo
- In Progress
- In Review
- Done

## Development Status

The core MVP functionality has been implemented.

Backend and frontend integration, JWT authentication,
user profile management, avatar storage, water records
and API documentation have been verified locally.

Final code review, deployment and production
regression testing are pending.

## MVP Presentation

The completed MVP will include a deployed frontend, backend REST API, persistent database, and demonstration of the core user workflows.
