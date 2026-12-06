# Community Health Worker Data Platform

CIS 3339 Fall 2026 group project. A MEVN app (MongoDB, Express, Vue 3, Node) for nonprofit Community Health Workers to manage clients, events, and services.

```text
backend/    Express REST API (port 3000 by default)
frontend/   Vue 3 + Vite single-page app
```

## Prerequisites

- Node.js 20 LTS (18 or later works) and npm
- A MongoDB database. We use MongoDB Atlas. A local MongoDB 6+ also works.
- Git

Check your versions:

```bash
node -v
npm -v
```

## 1. Clone the repo

```bash
git clone https://github.com/felicitygrande21/data-platform.git
cd data-platform
```

## 2. Set up the database (MongoDB Atlas)

1. Create a free cluster in MongoDB Atlas.
2. Under **Database Access**, create a database user with read and write access.
3. Under **Network Access**, add `0.0.0.0/0` so the app and graders can connect from any IP.
4. Under **Connect > Drivers**, copy the connection string. Replace `<password>` and add the database name before the `?`, for example `.../dataplatform?retryWrites=true&w=majority`.

## 3. Configure environment variables

Each app has its own `.env` file. These are not committed to GitHub; they are submitted separately through Canvas.

### backend/.env

| Variable | Required | Example | Purpose |
| --- | --- | --- | --- |
| `MONGO_URL` | Yes | `mongodb+srv://user:pass@cluster.mongodb.net/dataplatform` | MongoDB connection string |
| `PORT` | No | `3000` | Port the API listens on. Defaults to 3000. |
| `ORG_ID` | Yes | `64e0380b3cc28d087655693b` | 24-character ObjectId of the organization this instance serves. Data from other orgs is never returned. |
| `JWT_SECRET` | Yes | any long random string | Signs and verifies login tokens |
| `CORS_ORIGIN` | Yes | `http://localhost:4173,http://localhost:5173` | Frontend URLs allowed to call the API, separated by commas. 4173 is `npm run preview`, 5173 is `npm run dev`. |

### frontend/.env

| Variable | Required | Example | Purpose |
| --- | --- | --- | --- |
| `VITE_ROOT_API` | Yes | `http://localhost:3000` | Backend URL, no trailing slash. Read at build time, so rebuild after changing it. |

A template is in `frontend/.env.example`.

## 4. Install and initialize the backend

```bash
cd backend
npm install
npm run db:init
```

`db:init` checks the `.env` values first and stops with a clear message if one is missing. It then creates the organization matching `ORG_ID`, the two demo users, sample clients, services and events, and one event registration. It is safe to run more than once; it never creates duplicates or deletes data.

Start the API:

```bash
npm start
```

You should see `Database connection Success!` and `Server listening on port 3000`. Check it at `http://localhost:3000/health`, which returns `{ "status": "ok", "db": "connected" }`.

## 5. Build and run the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run build
npm run preview
```

`npm run build` creates the production build in `frontend/dist`. `npm run preview` serves it at `http://localhost:4173`.

For development with hot reload, use `npm run dev` instead (runs at `http://localhost:5173`). Both ports are already allowed by `CORS_ORIGIN` in the provided `.env`.

## 6. Log in

| Username | Password | Role | Access |
| --- | --- | --- | --- |
| `admin` | `admin` | editor | View, create, edit, delete, register clients for events |
| `user` | `user` | viewer | View only. Edit buttons are disabled and editor routes redirect. |

## Deploying to a host

The steps are the same on any host:

1. **Database:** use the same Atlas cluster. Keep `0.0.0.0/0` in Network Access or add the host's IPs.
2. **Backend:** deploy the `backend` folder as a Node web service. Build command `npm install`, start command `node app.js`. Set every `backend/.env` variable in the host's environment settings, with `CORS_ORIGIN` set to the frontend's live URL. Run `npm run db:init` once.
3. **Frontend:** deploy the `frontend` folder as a static site. Build command `npm install && npm run build`, publish directory `dist`. Set `VITE_ROOT_API` to the backend's live URL before building.
4. **SPA fallback:** the router uses HTML5 history mode, so the host must serve `index.html` for any unknown path. Otherwise refreshing a page like `/findclient` returns 404. On most static hosts this is a rewrite rule from `/*` to `/index.html`. `npm run preview` already handles this.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `Mongo Connection Error` | Check `MONGO_URL`, the database user's password, and Atlas Network Access. |
| Login says "Invalid username or password" for `admin` | Run `npm run db:init`, and confirm `ORG_ID` matches the seeded org. |
| Frontend shows "Unable to reach the server" | Backend isn't running, `VITE_ROOT_API` is wrong, or `CORS_ORIGIN` doesn't match the frontend URL. Rebuild the frontend after changing `.env`. |
| 404 when refreshing a page on a host | Add the SPA fallback rewrite (see above). |

## Known limitations

- One deployed instance serves one organization, set by `ORG_ID`.
- Login tokens last 30 days and are stored in the browser.
- The demo credentials (`admin`/`admin`, `user`/`user`) are for grading only and must not be used in a real deployment.

## Team

Baochau Nguyen, Fatima Chaudhry, Felicity Grande, Mahreen Malik, Tazien Malik