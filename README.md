# 🌿 EcoShare – Campus Carpooling & Bike Sharing System

A full-stack, production-ready web application for campus ride-sharing. Built with React, Node.js, Express, and MongoDB.

---

## 🏗️ Tech Stack

| Layer       | Technology                          |
|-------------|-------------------------------------|
| Frontend    | React 19 + Vite + React Router DOM  |
| Backend     | Node.js + Express.js                |
| Database    | MongoDB + Mongoose                  |
| Auth        | JWT (JSON Web Tokens) + bcryptjs    |
| Styling     | Vanilla CSS (custom dark design system) |

---

## 📁 Folder Structure

```
eco share/
├── backend/
│   ├── server.js              # Express entry point
│   ├── .env                   # Backend env variables
│   ├── package.json           # Backend dependencies
│   ├── config/
│   │   └── db.js              # MongoDB connection
│   ├── models/
│   │   ├── User.js            # User schema
│   │   ├── Ride.js            # Ride schema
│   │   └── Booking.js         # Booking schema
│   ├── middleware/
│   │   └── auth.js            # JWT protect + adminOnly
│   └── routes/
│       ├── auth.js            # /api/auth/*
│       ├── rides.js           # /api/rides/*
│       └── admin.js           # /api/admin/*
└── frontend/
    ├── index.html
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css      # Full design system
        ├── api/
        │   └── index.js   # Axios client + all API calls
        ├── context/
        │   └── AuthContext.jsx
        ├── components/
        │   ├── Navbar.jsx
        │   ├── RideCard.jsx
        │   └── ProtectedRoute.jsx
        └── pages/
            ├── Login.jsx
            ├── Register.jsx
            ├── Dashboard.jsx
            ├── CreateRide.jsx
            ├── LiveTrips.jsx
            └── Admin.jsx
```

---

## 🚀 Running Locally

### Prerequisites
- Node.js v18+
- MongoDB (local or MongoDB Atlas)

### 1. Clone / open the project folder

### 2. Setup Backend

```bash
# Navigate to the backend folder:
cd backend

# Install dependencies
npm install

# Edit .env — set your MONGO_URI
# Default: mongodb://localhost:27017/ecoshare

# Start the development server
npm run dev     # starts on http://localhost:5001
```

### 3. Setup Frontend

```bash
cd frontend
npm install
npm run dev     # starts on http://localhost:5173
```

---

## 🔐 Authentication

- Register with an **institutional email** (`.edu` or `.ac.in`)
- JWT token stored in localStorage, auto-attached to all requests
- Protected routes redirect unauthenticated users to `/login`

### Making an Admin User

After registering, open MongoDB and manually set:
```json
{ "role": "admin" }
```
on your user document, or run:
```bash
# In MongoDB shell:
db.users.updateOne({ email: "you@college.edu" }, { $set: { role: "admin" } })
```

---

## 🔌 API Endpoints

### Auth
| Method | Endpoint              | Description         |
|--------|-----------------------|---------------------|
| POST   | /api/auth/register    | Register new user   |
| POST   | /api/auth/login       | Login + get token   |
| GET    | /api/auth/me          | Get current user    |

### Rides
| Method | Endpoint              | Description              |
|--------|-----------------------|--------------------------|
| POST   | /api/rides/create     | Create a new ride        |
| GET    | /api/rides            | Get all active rides     |
| GET    | /api/rides/my         | Get my posted rides      |
| GET    | /api/rides/joined     | Get rides I've joined    |
| GET    | /api/rides/:id        | Get single ride          |
| POST   | /api/rides/:id/join   | Join a ride              |
| POST   | /api/rides/:id/leave  | Leave a ride             |
| PATCH  | /api/rides/:id/complete | Mark ride complete     |

### Admin (Admin role required)
| Method | Endpoint              | Description         |
|--------|-----------------------|---------------------|
| GET    | /api/admin/users      | All users           |
| GET    | /api/admin/rides      | All rides           |
| GET    | /api/admin/stats      | Platform stats      |
| DELETE | /api/admin/rides/:id  | Delete a ride       |

---

## ✨ Features

- 🔐 Institutional email-only registration (`.edu`, `.ac.in`)
- 🎫 JWT-based authentication with role-based access
- 🚗 Car & bike ride posting
- 📊 Live Trips board with **15-second auto-polling**
- 💺 Real-time seat management (auto-marks ride "full")
- 🚫 Duplicate join prevention via DB unique index
- ⚡ Dashboard with stats: rides created, joined, active, completed
- 🔍 Search & filter on Live Trips board
- 🛡️ Admin panel: user list, all rides, stats, delete rides
- 📱 Fully responsive dark-mode UI

---

## 🌐 Environment Variables

### Backend (`backend/.env`)
```
PORT=5001
MONGO_URI=mongodb://localhost:27017/ecoshare
JWT_SECRET=your_jwt_secret_here
CLIENT_URL=http://localhost:5173
ALLOWED_EMAIL_DOMAIN=.edu,.ac.in,.college.edu
NODE_ENV=development
```

### Frontend (`frontend/.env`)
```
VITE_API_URL=http://localhost:5001/api
```

---

## 📄 License
MIT — Built for campus use.
