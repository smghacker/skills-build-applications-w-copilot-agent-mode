# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Implementation decisions for the current exercise:

- Presentation tier decision: Keep route-specific rendering in React components and use the shared API client; expose accessible loading, empty, and error states.
- Logic tier decision: Keep input validation and capability behavior in explicit service functions; return deliberate 4xx responses for invalid or unknown resources.
- Data tier decision: Enforce required fields and sensible constraints in Mongoose schemas; seed stable demo records with upserts without clearing unrelated data.
- Activity tracking approach: Validate ObjectId syntax and existing user/team references, then persist submitted activity fields with points derived from minutes and a creation timestamp.
- Team management approach: Require a name and mascot, default members to an empty array, and validate submitted member references.
- Leaderboard approach: Sum activity points per team, include teams with no activity at zero points, and assign ranks after sorting descending.
- Workout suggestions approach: Match a user by email, prefer a workout matching the fitness goal, fall back to recent activity focus, and explain the recommendation.

### Smallest safe implementation order

1. Define and validate the Mongoose models, then seed stable demo data idempotently; verify the data contract tests.
2. Implement activity and team service validation and persistence; verify their API contracts.
3. Implement leaderboard aggregation and workout recommendations; verify both API contracts.
4. Implement the frontend views using the shared API client and accessible request states; verify the frontend contract tests.
5. Run both builds and the backend and frontend contract suites to verify the integrated application.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` (schema requirements and repeatable seeding)
- API command: `npm run test:api --prefix octofit-tracker/backend` (validation, persistence, ranking, and personalized suggestions)
- Frontend command: `npm test --prefix octofit-tracker/frontend` (API rendering and accessible loading, empty, and error states)
- Backend build command: `npm run build --prefix octofit-tracker/backend` (TypeScript correctness)
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` (TypeScript and production bundle)

Latest recorded validation: no failures; backend contracts passed (9 tests), frontend contracts passed (15 tests), and both builds passed.
