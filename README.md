# DishDive

A dish-first food discovery app (MERN): search for a dish or craving, compare dishes across restaurants, save favourites, and read reviews. Restaurant owners manage their own menus and admins moderate the platform.

**Stack:** MongoDB (Atlas) · Express 5 · React 19 + Vite · Node.js. Search interprets typed cravings with Google Gemini, but every dish shown comes from MongoDB.

## Repository layout

```
client/   React + Vite frontend  (http://localhost:5173)
server/   Express REST API       (http://localhost:5000)
```

## Prerequisites

- Node.js 20 or newer (developed on Node 24)
- A MongoDB connection string (the team's shared Atlas database, or a local MongoDB)
- Optional: a Google Gemini API key (only needed for craving search)

## Setup

### 1. Backend

```bash
cd server
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
```

Fill in `server/.env`:

| Variable              | Required | Notes                                                                                |
| --------------------- | -------- | ------------------------------------------------------------------------------------ |
| `MONGO_URI`         | yes      | MongoDB connection string                                                            |
| `JWT_SECRET`        | yes      | Any long random string                                                               |
| `PORT`              | no       | Defaults to 5000                                                                     |
| `JWT_EXPIRES_IN`    | no       | Defaults to `1d`                                                                   |
| `GEMINI_API_KEY`    | no       | Without it, search shows a friendly "unavailable" message; the rest of the app works |
| `GEMINI_MODEL`      | no       | Defaults to `gemini-3.5-flash-lite`                                                |
| `AUTO_TAG` | no | Defaults to on when a Gemini key exists: new dishes get search tags automatically in the background. `false` turns it off |
| `MALAIKA_DEMO_MODE` | no       | `true` enables the `/module-login` test page (development only)                  |

`.env` is git-ignored. **Never commit it or share keys in chat or in the repository.**

```bash
npm run dev               # starts the API on port 5000
```

### 2. Frontend

```bash
cd client
npm install
npm run dev               # starts the app on http://localhost:5173
```

The client calls the API at `http://localhost:5000/api`, so start the backend first.

## Roles and access control

There are exactly four roles. Authorization is enforced on the backend (JWT + role middleware), not just by hiding links in the UI.

| Role            | Stored in DB as            | What they can do                                                                           |
| --------------- | -------------------------- | ------------------------------------------------------------------------------------------ |
| Guest           | not stored (not logged in) | Browse dishes and menus, view reviews, search                                              |
| Registered User | `user`                   | Everything a guest can, plus favourites/collections, writing reviews, profile              |
| Restaurant      | `owner`                  | Registered User abilities plus the owner dashboard to manage their own restaurant's dishes |
| Admin           | `admin`                  | Everything, plus the admin panel to moderate restaurants, users and reviews                |

- Anyone can register as a Registered User or Restaurant at `/register`.
- **Admins can never self-register.** Create one from the server folder:

```bash
# new admin
npm run create-admin -- admin@example.com "StrongPassword1!" "Admin Name"

# or promote an account that is already registered
npm run create-admin -- you@example.com --promote
```

After being promoted, log out and back in; the Admin link then appears and the panel is at `/admin`.

## Craving search

Type something like `spicy chicken under Rs. 800` or `bbq`. Gemini only turns the text into structured filters (dish, price, tags); results are always real dishes from MongoDB. It tolerates spelling variants (bbq/barbeque, kebab/kabab), price formats (`Rs500`, `500 rs`, `2k`) and rejects non-food queries.

## Useful scripts

| Where      | Command                  | Purpose                                                                 |
| ---------- | ------------------------ | ----------------------------------------------------------------------- |
| `server` | `npm run dev`          | Start API with auto-reload                                              |
| `server` | `npm test`             | Run the backend test suite (uses its own throwaway test database setup) |
| `server` | `npm run create-admin` | Create or promote an admin (see above)                                  |
| `server` | `npm run seed-demo-reviews` | Adds clearly-labelled demo reviews (68 across 18 dishes) from "Demo Reviewer" accounts. Dry run by default; `-- --apply` writes, `-- --remove --apply` undoes. Local DB only unless `--allow-remote` |
| `server` | `npm run tag-dishes`   | Pre-generate search tags for dishes (needs `GEMINI_API_KEY`)          |
| `client` | `npm run dev`          | Start the frontend                                                      |
| `client` | `npm run build`        | Production build into `client/dist`                                   |
| `client` | `npm run lint`         | Lint the frontend                                                       |

> Warning: `server/seed.js` wipes the database it is pointed at. Never run it against the shared Atlas database.

## Troubleshooting

- **Server crashes on start with "Cannot find module"**: run `npm install` inside `server/`.
- **MongoDB `querySrv ECONNREFUSED`**: your network blocks SRV DNS lookups; the server already switches to public DNS, otherwise check your connection. Also make sure your IP is allowed in Atlas under Network Access.
- **Search says it is unavailable**: `GEMINI_API_KEY` is missing or invalid in `server/.env`.
- **Logged in but "Login required" or logged out unexpectedly**: restart the backend after editing `.env`, then log out and log in again.
- **Port in use**: change `PORT` in `.env`, or stop whatever is using 5000 / 5173.

## Team

Team 404, CS-05 A, Web Technologies. Authentication, role-based access control and craving search: Syed Ayaan, discovery and comparison: Aimen Ijaz, collections and reviews: Haider Asif, owner dashboard, profile and admin moderation: Malaika Baqi.
