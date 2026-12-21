# DishDive

A dish-first food discovery app (MERN): search for a dish or a craving, compare dishes across restaurants, save favourites, and read and write reviews. Restaurant owners manage their own menus and admins moderate the whole platform.

**Stack:** MongoDB (Atlas) · Express 5 · React 19 + Vite · Node.js. Search uses Google Gemini only to *interpret* typed text; every dish shown always comes from MongoDB.

## Features

- **Discover and compare:** dish-first browsing, restaurant menus, side-by-side comparison.
- **Craving search:** type what you want, in your own words (see [Craving search](#craving-search)).
- **Reviews and ratings:** one review per person per dish, weighted ratings, reporting and moderation.
- **Collections:** a Favorites list plus your own collections.
- **Owner dashboard:** restaurants manage their own dishes, prices and photos.
- **Admin panel:** approve restaurants, handle reported reviews, suspend users, and edit or delete any dish.
- **Role-based access:** four roles, enforced on the backend.

## Repository layout

```
client/   React + Vite frontend  (http://localhost:5173)
server/   Express REST API       (http://localhost:5000)
```

## Prerequisites

- Node.js 20 or newer (developed on Node 24)
- A MongoDB connection string (the team's shared Atlas database, or a local MongoDB)
- Optional: a Google Gemini API key (only needed for craving search and automatic tagging)

## Setup

### 1. Backend

```bash
cd server
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
```

Fill in `server/.env`:

| Variable            | Required | Notes                                                                                                                       |
| ------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------- |
| `MONGO_URI`         | yes      | MongoDB connection string                                                                                                   |
| `JWT_SECRET`        | yes      | Any long random string                                                                                                      |
| `PORT`              | no       | Defaults to 5000                                                                                                            |
| `JWT_EXPIRES_IN`    | no       | Defaults to `1d`                                                                                                            |
| `GEMINI_API_KEY`    | no       | Without it, search shows a friendly "unavailable" message and tagging is off; the rest of the app works                     |
| `GEMINI_MODEL`      | no       | Defaults to `gemini-3.5-flash-lite`                                                                                         |
| `AUTO_TAG`          | no       | On by default when a Gemini key exists: new dishes get search tags in the background. `false` turns it off                  |
| `MALAIKA_DEMO_MODE` | no       | `true` enables the `/module-login` test page (development only)                                                             |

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

| Role            | Stored in DB as            | What they can do                                                                                                            |
| --------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Guest           | not stored (not logged in) | Browse dishes and menus, read reviews, search. Cannot write, edit or report reviews                                         |
| Registered User | `user`                     | Everything a guest can, plus favourites/collections, writing reviews, profile                                               |
| Restaurant      | `owner`                    | Registered User abilities plus the owner dashboard to manage **their own** restaurants and dishes                           |
| Admin           | `admin`                    | Everything, plus the admin panel: approve restaurants, moderate reviews and users, and edit or delete **any** dish           |

- Anyone can register as a Registered User or Restaurant at `/register`.
- **Admins can never self-register.** Create one from the server folder:

```bash
# new admin
npm run create-admin -- admin@example.com "StrongPassword1!" "Admin Name"

# or promote an account that is already registered
npm run create-admin -- you@example.com --promote
```

After being promoted, log out and back in; the Admin Panel link then appears and the panel is at `/admin`.

- After signing in you land on the home page. Your role is shown only on your profile page.
- Login and register are rate limited (50 attempts per 15 minutes).

## Craving search

Type something like `spicy chicken under Rs. 800`, `bbq`, `something really greasy but satisfying` or `something authentic`.

How a search runs:

1. **Clean up the text.** Prices written many ways (`Rs500`, `Rs. 500`, `500 rs`, `500/-`, `2k`) become one form.
2. **Check the saved searches.** If the same phrase was interpreted before, the saved result is reused and Gemini isn't called. Saved searches expire after 90 days and are rebuilt whenever the prompt version changes.
3. **Gemini interprets the text** into structured filters: main dish, extras (ingredients, tastes), cuisine, dietary needs, spice level, price range, minimum rating, plus two kinds of soft hints:
   - **Vibe tags:** a feeling turned into menu-style words ("greasy but satisfying" becomes greasy, rich, fried, loaded, comfort food, filling).
   - **Quality words:** authentic, traditional, best, famous and similar words. These can't be verified, so they **never exclude** a dish; they only influence ranking.
4. **Food gate.** Text that isn't about food, or has nothing concrete to search for, returns "That doesn't look like a food search." and no dishes.
5. **MongoDB finds the dishes.** The main dish must match (whole-word, plural and spelling variants such as bbq/barbeque and kebab/kabab). Price, rating, spice and availability are database conditions. Gemini never sees the database and never produces dishes.
6. **Ranking.** Name matches count most, then extras, cuisine and dietary words, then vibe tags and the dish's generated tags. Tie-breaks use the weighted rating.
7. **What reviewers say.** A word counts for a dish only if at least **2 different reviewers** use it (one vote each, reported reviews ignored). With no dish named, those dishes can also be found through their reviews. With a dish named, reviews only re-rank the matches. Review text is matched as plain words by our code and is never sent to Gemini. Matching dishes show "Reviewers mention: …".

Search is rate limited to 15 requests per minute per client.

### Dish tags (automatic)

Gemini writes open-ended tags, ingredients and synonyms for each dish from its own name, description, cuisine, category and restaurant name, and these are stored in a separate `DishTags` collection. With a Gemini key set, the server tags untagged dishes in small batches in the background (shortly after start, then every few minutes). When the tagging prompt version changes, all dishes are re-tagged over time, which uses Gemini quota. Set `AUTO_TAG=false` to turn this off, or run it by hand with `npm run tag-dishes`.

## Reviews and ratings

- One review per person per dish, enforced by a unique database index.
- Restaurant owners can't review their own restaurant's dishes.
- You can't report your own review, and guests can't write or report reviews.
- **Weighted rating.** Ranking uses `(v × R + 10 × C) / (v + 10)`, where `R` is a dish's average, `v` its number of reviews and `C` the site-wide average. A dish with one 5★ review therefore no longer outranks a dish with 100 reviews averaging 4.6. This is used for the home page shelves, the "Highest rated" sort, `GET /api/dishes?sort=rating` and search tie-breaks.
- The home page **Top Rated** shelf only includes dishes that have at least one real review.
- Reported reviews go to the admin panel, where they can be dismissed or removed. Removing a review recalculates the dish rating.

## Owner and admin dashboards

- **Owner dashboard (`/owner`):** a restaurant account manages its own restaurants and dishes. New restaurants (and changes to a restaurant's name or location) wait for admin approval. A dish with reviews can't be deleted by its owner; hide it instead.
- **Admin panel (`/admin`):** tabs for **Restaurants** (approve or unapprove), **Dishes** (every dish grouped by restaurant, with Edit, Hide/Show and Delete and a name search), **Reported reviews** and **Users** (suspend or restore).
- **Admins can manage every restaurant and dish**, in the Dishes tab or the owner dashboard, including deleting a dish together with its reviews. An admin's own edits keep a restaurant approved.

## Demo data

For demos, a script can add clearly-labelled demo reviews (68 reviews on 18 dishes) from accounts named `Demo Reviewer N` with `@dishdive.invalid` emails. Nobody can log in as them.

```bash
cd server
npm run seed-demo-reviews                       # dry run: shows what it would add
npm run seed-demo-reviews -- --apply            # writes the demo accounts and reviews
npm run seed-demo-reviews -- --remove --apply   # deletes them and fixes the ratings
```

It refuses to run against a non-local database unless you add `--allow-remote`. Only do that after telling the team, because everyone sharing the database will see the demo data. Real reviews from real accounts work exactly the same way.

## Useful scripts

| Where    | Command                     | Purpose                                                                                           |
| -------- | --------------------------- | ------------------------------------------------------------------------------------------------- |
| `server` | `npm run dev`               | Start API with auto-reload                                                                        |
| `server` | `npm test`                  | Run the backend test suite (uses its own throwaway local test database)                           |
| `server` | `npm run create-admin`      | Create or promote an admin (see above)                                                            |
| `server` | `npm run seed-demo-reviews` | Add or remove the labelled demo reviews (see above)                                               |
| `server` | `npm run tag-dishes`        | Tag untagged dishes now (needs `GEMINI_API_KEY`)                                                  |
| `client` | `npm run dev`               | Start the frontend                                                                                |
| `client` | `npm run build`             | Production build into `client/dist`                                                               |
| `client` | `npm run lint`              | Lint the frontend                                                                                 |

> Warning: `server/seed.js` wipes the database it is pointed at. Never run it against the shared Atlas database.

## Troubleshooting

- **Server crashes on start with "Cannot find module"**: run `npm install` inside `server/`.
- **MongoDB `querySrv ECONNREFUSED`**: your network blocks SRV DNS lookups; the server already switches to public DNS, otherwise check your connection. Also make sure your IP is allowed in Atlas under Network Access.
- **Search says it is unavailable**: `GEMINI_API_KEY` is missing or invalid in `server/.env`, or Gemini is briefly overloaded (a "high demand" 503 in the server console); try again in a moment.
- **Logged in but "Login required" or logged out unexpectedly**: restart the backend after editing `.env`, then log out and log in again.
- **`[reviews] could not build the one-review-per-user index`** in the server console: duplicate reviews from the same person already exist; remove the duplicates and restart.
- **Port in use**: change `PORT` in `.env`, or stop whatever is using 5000 / 5173.

## Team

Team 404, CS-05 A, Web Technologies. Authentication, role-based access control and craving search: Syed Ayaan, discovery and comparison: Aimen Ijaz, collections and reviews: Haider Asif, owner dashboard, profile and admin moderation: Malaika Baqi.
