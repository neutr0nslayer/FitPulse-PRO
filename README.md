# 🏋️ FitPulse PRO — Centralized Health & Weight Analytics Dashboard

**FitPulse PRO** is a full-stack, mobile-friendly health and weight tracking web application built with **React**, **TypeScript**, **Vite**, **Express**, and **SQLite**. It features centralized multi-user authentication, customizable user profiles (with default height configuration for automated BMI tracking), interactive Chart.js graphs, goal trajectory monitoring, and CSV export/import capabilities.

---

## ✨ Features

- 🔐 **Centralized User Authentication**: Full Sign Up and Log In system powered by JWT tokens & Bcrypt password hashing. Includes a 1-click **Demo Account** (`demo@fitpulse.pro` / `password123`) for instant preview.
- 📐 **Default Height & Automated BMI**: Set your default height during signup or in User Settings. Heights automatically pre-fill new weigh-in logs and calculate accurate BMI values dynamically.
- 📊 **Interactive Analytics & Graphs**: Superimposed Weight & BMI trends with target benchmark lines and timeframe selectors (1D, 1W, 1M, 1Y, ALL). Includes body fat %, muscle mass, and water weight composition breakdowns.
- 🎯 **Goal Progress Tracking**: Visual progress card displaying weight lost, remaining target weight, daily progress velocity, and estimated completion date.
- 📥 **CSV Export & Import**: Export your complete health log to CSV or import weight exports (including Samsung Health CSV format) into your centralized user account.
- 📱 **Mobile & Tablet Responsive**: Responsive glassmorphic UI optimized for mobile touch targets, phones, tablets, and desktop displays.
- 🗄️ **Multi-User Backend Persistence**: Centralized SQLite database isolating user records, weight goals, and unit preferences (kg/lbs) per account.

---

## 🛠️ Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Chart.js, `react-chartjs-2`, Lucide Icons, Glassmorphism Vanilla CSS
- **Backend**: Node.js, Express, SQLite3, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, CORS
- **Dev Tools & Deployment**: `concurrently`, Docker, Docker Compose, Nginx

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18.0.0 or higher
- [npm](https://www.npmjs.com/) v9.0.0 or higher

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/neutr0nslayer/Weight-Tracker.git
   cd Weight-Tracker
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

### Running Locally

Start both the Express REST API server and the Vite development server concurrently:

```bash
npm run dev:all
```

- **Frontend Web Dashboard**: [http://localhost:3000](http://localhost:3000)
- **API Backend Server**: [http://localhost:3001](http://localhost:3001)

#### Individual Commands:
- `npm run dev`: Start Vite dev server only (port 3000)
- `npm run server`: Start Express backend API server only (port 3001)
- `npm run build`: Build production bundle with TypeScript check

---

## 🔌 API Endpoints Summary

### Auth Routes
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Register a new account (`name`, `email`, `password`, `defaultHeightCm`, `unitPreference`, `startWeight`, `targetWeight`) |
| `POST` | `/api/auth/login` | Authenticate user & issue JWT token |
| `GET` | `/api/auth/me` | Fetch active user profile |
| `PUT` | `/api/auth/settings` | Update user settings (display name, default height, unit system) |

### Records & Goal Routes
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/records` | Get all weight records for logged-in user |
| `POST` | `/api/records` | Add or update a weight record |
| `DELETE` | `/api/records/:id` | Delete a weight record by ID |
| `POST` | `/api/records/import` | Bulk import weight records from CSV |
| `GET` | `/api/goal` | Get active user weight goal |
| `PUT` | `/api/goal` | Update user weight goal target |

---

## 🐳 Docker Deployment

The application includes a production-ready, full-stack container setup running the Express REST API, SQLite database with persistent Docker volume storage, and the React frontend bundle.

To build and launch the container with Docker Compose:

```bash
docker-compose up --build -d
```

- **Dashboard & API URL**: [http://localhost:8085](http://localhost:8085)
- **Data Persistence**: SQLite database is automatically persisted in the `fitpulse-data` Docker volume (`/app/data/health_tracker.db`).

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
