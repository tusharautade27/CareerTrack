# CareerTrack — Job Application Tracker

CareerTrack is a full-stack MERN (MongoDB Atlas, Express, React, Node.js) web application for tracking job applications, interview stages, and search progress in a responsive SaaS-style dashboard.

## Features

- **Authentication & Route Protection**: User registration, login, logout, password hashing with `bcryptjs`, JWT session persistence, automatic session validation (`GET /api/auth/me`), and protected/guest route guards.
- **User-Scoped Security**: Every application query, update, and deletion is strictly scoped to the authenticated `req.user._id`, with request payload whitelisting and URL/date validation.
- **Dashboard Analytics**: Real-time summary cards (total applications, active pipeline count, interviews, selected, rejected) and a color-coded status distribution bar chart built with Recharts.
- **Full Application CRUD**: Create, view, edit, and delete job applications with company, role, location, job type, status, applied date, optional interview date, job posting link, and notes.
- **Search, Filtering & Sorting**: Filter by status and job type, search across company/role/location/notes, sort by date or company name, and reset filters with one click.
- **Responsive SaaS UI**: Adaptive sidebar + mobile topbar sign-out, accessible modals (`Escape` to close), inline form validation, and status toast notifications.

## Tech Stack

- **Frontend**: React 19, Vite 8, React Router, Recharts, Lucide React
- **Backend**: Node.js, Express 5, Mongoose 9, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`
- **Database**: MongoDB Atlas

## Project Structure

```text
CareerTrack/
├── client/                 # React + Vite frontend
│   ├── src/
│   │   ├── components/     # ProtectedRoute
│   │   ├── context/        # AuthContext and hooks
│   │   ├── lib/            # API client and application helpers
│   │   └── pages/          # AuthPage and Dashboard
│   ├── tests/              # Client helper unit tests
│   ├── .env.example
│   └── vite.config.js
├── server/                 # Node.js + Express backend
│   ├── src/
│   │   ├── config/         # MongoDB Atlas connection
│   │   ├── controllers/    # Auth & application controllers
│   │   ├── middleware/     # JWT protect middleware
│   │   ├── models/         # User & Application Mongoose schemas
│   │   ├── routes/         # Express route definitions
│   │   ├── app.js          # Express app setup
│   │   └── server.js       # Server entrypoint
│   ├── tests/              # Backend API integration tests
│   └── .env.example
└── .gitignore
```

## Getting Started

### Prerequisites

- Node.js `v20+` (tested on `v24.16.0`)
- npm `v10+`
- A MongoDB Atlas cluster connection URI

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd CareerTrack
```

### 2. Configure Environment Variables

Create `server/.env` from `server/.env.example`:

```bash
cp server/.env.example server/.env
```

`server/.env` variables:

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | Port for the Express API server | `5001` |
| `MONGODB_URI` | MongoDB Atlas connection string | `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/careertrack?retryWrites=true&w=majority` |
| `JWT_SECRET` | Secret key used to sign JWT tokens | `replace_with_a_long_random_secret` |
| `CLIENT_URL` | Allowed CORS origin(s) for the frontend | `http://localhost:5173` |

Create `client/.env` from `client/.env.example` (optional if using the default `http://localhost:5001/api`):

```bash
cp client/.env.example client/.env
```

`client/.env` variables:

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_URL` | Base URL for backend API requests | `http://localhost:5001/api` |

### 3. Install Dependencies & Run Locally

Start the backend server (from `server/`):

```bash
cd server
npm install
npm run dev
```

Start the frontend dev server (from `client/` in a second terminal):

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## API Endpoints

### Health

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Verify API server status |

### Authentication

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Private | Get currently authenticated user |

### Applications

All `/api/applications` routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/applications` | Private | List applications for current user (supports `status`, `jobType`, `search`, `sort`) |
| `GET` | `/api/applications/:id` | Private | Fetch a single application owned by current user |
| `POST` | `/api/applications` | Private | Create a new job application |
| `PUT` | `/api/applications/:id` | Private | Update an existing application owned by current user |
| `DELETE` | `/api/applications/:id` | Private | Delete an application owned by current user |

## Testing, Linting & Production Build

Run backend integration tests:

```bash
cd server && npm test
```

Run client unit tests, ESLint, and production build:

```bash
cd client && npm test && npm run lint && npm run build
```

## Screenshots

### Login & Registration
![Login and Registration](docs/screenshots/auth.png)

### Dashboard Overview
![Dashboard Overview](docs/screenshots/dashboard.png)

### Add / Edit Application Modal
![Add Application Modal](docs/screenshots/modal.png)
