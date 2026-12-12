# MY-DAYS — Personal Productivity Management Application

MY-DAYS is a full-stack personal productivity management web application built with **React**, **Node.js**, **Express.js**, and **MongoDB**.

## Features

- **Authentication**: Register, Login, JWT session management, profile updates, and password changes.
- **Dashboard**: Real-time statistics (total, completed, pending, overdue tasks, active projects), weekly productivity chart, completion rate, recent tasks, upcoming deadlines, and project progress cards.
- **Tasks**: Full CRUD, List & Kanban views, search, status/priority filtering, sorting, due-status badges (`Overdue`, `Due Today`, `This Week`, `On Track`), days remaining, and 5-second delete Undo.
- **Projects**: Full CRUD, progress tracking (0–100%), status & priority filters, associated task counts, and dedicated Project Details view.
- **Calendar**: Monthly calendar displaying task due dates and project deadlines, day selection panel, and quick task creation from any date.
- **Reports & Analytics**: Recharts visualizations for weekly & monthly productivity, priority distribution, status distribution, and project progress overview.
- **Start Here & Settings**: Onboarding guide, dark/light theme switcher, CSV exports (`tasks.csv`, `projects.csv`), JSON backup & restore, and explicit Sample Data load/clear controls.

## Tech Stack

- **Frontend**: React 19, Vite, React Router DOM, Axios, Lucide React, Recharts
- **Backend**: Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, `cors`, `dotenv`
- **Database**: MongoDB (`mongodb://localhost:27017/mydays`)

## Prerequisites

1. **Node.js** (v18+ recommended)
2. **MongoDB** (Community Server running locally on port `27017`)

## Local Setup

### 1. Environment Variables

Backend (`backend/.env`):
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/mydays
JWT_SECRET=replace_with_a_secure_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Frontend (`frontend/.env`):
```env
VITE_API_URL=http://localhost:5000/api
```

### 2. Start MongoDB

Ensure your local MongoDB server is running before starting the backend.

### 3. Start Backend

```bash
cd backend
npm install
npm run dev
```

### 4. Start Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser, register an account, and start using MY-DAYS.

## API Endpoints

- `POST /api/auth/register` — Register a new user
- `POST /api/auth/login` — Login and receive JWT
- `GET /api/auth/me` — Get current user
- `PUT /api/auth/profile` — Update name/email
- `PUT /api/auth/password` — Change password
- `GET/POST /api/tasks`, `GET/PUT/DELETE /api/tasks/:id`, `PATCH /api/tasks/:id/status`
- `GET/POST /api/projects`, `GET/PUT/DELETE /api/projects/:id`, `PATCH /api/projects/:id/progress`, `PATCH /api/projects/:id/status`
- `GET /api/dashboard` — Aggregated dashboard statistics
- `GET /api/calendar?year=YYYY&month=MM` — Monthly tasks & project deadlines
- `GET /api/reports` — Productivity analytics & distributions
- `GET /api/export/tasks.csv`, `GET /api/export/projects.csv`, `GET /api/export/backup`, `POST /api/export/import`
- `POST /api/sample`, `DELETE /api/sample` — Create/clear sample data
