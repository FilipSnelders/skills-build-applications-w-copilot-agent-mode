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

Implement the data, logic, and presentation tiers in that order, using the existing contracts as the test-driven checkpoints.

- Presentation tier decision: Keep navigation and rendering in React components. Use the shared API client and relative `/api` paths; show accessible loading, empty, and error states for each capability. Request workout suggestions for a specific user.
- Logic tier decision: Keep Express routes responsible for HTTP requests and responses, and put validation and business operations in services. Return deliberate 4xx responses for invalid inputs and missing resources. Do not add authentication.
- Data tier decision: Use Mongoose models for users, teams, activities, and workouts, with required fields and references. Keep the existing seed idempotent and preserve unrelated records, including when a seeded user changes teams.
- Activity tracking approach: Validate the activity type, positive minutes, and well-formed existing user and team IDs before saving. Award one point per minute and set `occurredAt` on creation; return the saved record and list persisted activities.
- Team management approach: Validate the name and mascot, preserve supplied member IDs, and return created and listed teams with their members. Reject a missing name with `400`.
- Leaderboard approach: Sum activity points per team, sort totals in descending order, and return each team name, total, and 1-based rank.
- Workout suggestions approach: Look up the user by email, consider their fitness goal and recent activities, and return a matching workout with an explanatory reason. Return `404` for an unknown user.

## Test plan

Run the relevant contract tests after each small change, then run both builds. Backend contract tests use `mongodb-memory-server`, which may need to download a MongoDB binary; they do not depend on the local MongoDB service.

| Check | Command | Baseline result (2026-12-03) | Completion criterion |
| --- | --- | --- | --- |
| Data tier | `npm run test:data --prefix octofit-tracker/backend` | Four model-validation tests failed; the seed test timed out while the MongoDB binary was downloading. | Required fields and references validate, and seeding is representative, idempotent, and non-destructive. |
| API | `npm run test:api --prefix octofit-tracker/backend` | MongoDB setup timed out during the download, so all four tests were skipped; teardown also failed because setup had not completed. API behavior was not verified. | Activity and team creation/listing, leaderboard ranking, and personalized suggestions pass, including invalid and missing references. |
| Frontend | `npm test --prefix octofit-tracker/frontend` | All 15 tests failed: data rendering, user-specific workout requests, and loading, empty, and error states are not implemented. | All four screens render API data and accessible loading, empty, and failure states. |
| Backend build | `npm run build --prefix octofit-tracker/backend` | Not run. | TypeScript check passes. |
| Frontend build | `npm run build --prefix octofit-tracker/frontend` | Not run. | TypeScript check and Vite build pass. |

Resolve the test MongoDB binary download and rerun the data and API tests before interpreting their database-dependent results. For an end-to-end check, run MongoDB on port `27017`, seed the database, and verify the API and frontend on ports `8000` and `5173`.
