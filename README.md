# Campus Lost & Found System (CLF)

A clean, PERN-stack (**PostgreSQL, Express.js, React, Node.js**) web application built for Ahram Canadian University (`SWE303` Phase 1) that lets students report lost and found campus items, browse and filter listings, submit ownership claims, and lets admins review claims and mark items recovered.

## Key Features & Use Cases (`UC-01`–`UC-08`)

- **UC-01 — Register Account (`Guest`):** Self-registration always assigns `role = 'student'` with `bcryptjs` password hashing.
- **UC-02 — Browse & Filter Items (`Guest`, `Student`, `Admin`):** Filter campus listings by keyword, type (`lost` / `found`), category, and status (`ACTIVE` / `RECOVERED`).
- **UC-03 — View Item Details (`Guest`, `Student`, `Admin`):** Full description, optional uploaded photo, and privacy-gated reporter contact email (visible only to owner, admin, or approved claimant).
- **UC-04 — Log In (`Student`, `Admin`):** JWT Bearer authentication (7-day expiry) with lowercase email normalization and client-side logout.
- **UC-05 — Report Lost/Found Item (`Student`):** Publishes an `ACTIVE` item with an optional single photo upload (`JPEG`, `PNG`, or `WebP`, max `5 MB`) handled via Multer.
- **UC-06 — Manage Own Items (`Student`):** Edit details, mark `ACTIVE`/`RECOVERED`, or delete own items (deleting an item removes its uploaded photo from disk).
- **UC-07 — Submit Ownership Claim (`Student`):** Submit written proof on another student's `ACTIVE` `found` item (prevents self-claims and duplicate pending claims).
- **UC-08 — Review Ownership Claims (`Admin`):** View `PENDING` claims and `Approve` (atomically marks the item `RECOVERED` in a `BEGIN/COMMIT` transaction) or `Reject`.

## Database Schema (3 Tables, No Triggers)

Database name: **`clf_simple_db`** (`backend/schema.sql`)

- `users` (`id`, `name`, `email`, `password_hash`, `role`, `created_at`)
- `items` (`id`, `title`, `description`, `type`, `category`, `location`, `image_url`, `status`, `user_id` FK -> `users.id`, `created_at`)
- `claims` (`id`, `item_id` FK -> `items.id`, `claimant_id` FK -> `users.id`, `proof_description`, `status`, `created_at`)

All foreign keys use `ON DELETE CASCADE`, with `CHECK` constraints enforcing valid enum values.

## Project Structure

```text
Campus-Lost-and-Found/
├── backend/            # Express API, PostgreSQL pool, JWT & Multer middleware, schema & seed
├── frontend/           # React + Vite SPA (proxies /api and /uploads to :5000)
├── diagrams/           # ArgoUML 0.35.1 .zargo sources, exported .png, and printable .pdf
├── docs/               # Use Case tables, Class table, Activity & Sequence documentation
└── jira_screenshots/   # Jira CLFS Scrum board, timeline, velocity, burndown & JQL captures
```

## Demo Accounts (Seeded)

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Admin** | Peter Hany | `admin@campus.edu` | `Admin1234!` |
| **Student** | Ahmed Magdy | `ahmed@campus.edu` | `Student123!` |
| **Student** | George Ashraf | `george@campus.edu` | `Student123!` |

## Running Locally (2 Terminals)

### 1. Backend Setup

1. Create a PostgreSQL database named `clf_simple_db`.
2. Copy `backend/.env.example` to `backend/.env` and update `DATABASE_URL` and `JWT_SECRET`.
3. Apply the schema (`backend/schema.sql`), then start the backend:

```powershell
cd backend
npm install
npm run seed
npm start
```

Backend runs on **http://localhost:5000** (`GET /api/health`).

### 2. Frontend Setup

```powershell
cd frontend
npm install
npm run dev
```

Frontend runs on **http://localhost:5173**.

## Team Members (`SWE Lab 3`)

| Student ID | Name |
| :--- | :--- |
| `42410255` | Peter Hany |
| `42410194` | George Ashraf |
| `42410410` | Abdallah Aboghaly |
| `42410462` | Ahmed Magdy |
| `42410198` | John Maged |
