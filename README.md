# FitPulse PRO — Health, Weight & GLP-1 Analytics Dashboard (PWA + Android APKs)

**FitPulse PRO** is an offline-capable, neumorphic health, weight, BMI, and GLP-1 analytics platform built with **React 19**, **TypeScript**, **Vite**, **Chart.js**, **Express**, **SQLite**, and **Capacitor (Android)**.

It ships as a **Web PWA with automatic online sync** plus **two side-by-side Android APKs**:
- **FitPulse Pro (Offline APK)** — 100% offline on-device app, no account/auth required, multi-profile support with optional **4-digit numeric PIN lock**.
- **FitPulse Pro Cloud (Online APK)** — Connected to your Express + SQLite backend with JWT authentication, offline-first sync queue, and a configurable **Online Server URL**.

---

## Screenshots

### Desktop — Dark Emerald Neumorphism & Nested Accordion Sidebar
![FitPulse Pro Desktop Overview](docs/screenshots/desktop-overview.png)

### Mobile — Responsive Horizontal Tabs & Bottom Navigation
<p align="center">
  <img src="docs/screenshots/mobile-overview.png" alt="FitPulse Pro Mobile View" width="320" />
</p>

---

## Download Android APKs

| App | Package ID | Mode | Download |
| :--- | :--- | :--- | :--- |
| **FitPulse Pro (Offline)** | `pro.fitpulse.offline` | 100% offline, no login, local profiles + optional 4-digit PIN | [Download FitPulse-Pro-Offline.apk](https://github.com/neutr0nslayer/Weight-Tracker/raw/main/releases/FitPulse-Pro-Offline.apk) |
| **FitPulse Pro Cloud (Online)** | `pro.fitpulse.online` | Syncs with your online backend (LAN HTTP or hosted HTTPS) | [Download FitPulse-Pro-Online.apk](https://github.com/neutr0nslayer/Weight-Tracker/raw/main/releases/FitPulse-Pro-Online.apk) |

> Both APKs use distinct Android package IDs and icons so they can be installed **side-by-side** on the same device.

---

## Key Features

- **Neumorphic Dark Emerald & Soft Sage Themes:** High-contrast Dark (`#17251F` / `#20332A` / `#66B58B`) and Soft Light (`#DDEBE5` / `#E8F1EC` / `#477D68`) themes with 1-click **Privacy Blur Mode**.
- **Collapsible Nested Sidebar Navigation:** Expandable accordion sections (**Overview**, **Personal**, **GLP-1**, **Photos**, **History**, **Tools**) with **Settings** anchored above Account/Login, smooth animations, and responsive mobile drawer + horizontal tabs + bottom navigation.
- **Weight Trajectory, Velocity & Dynamic Multi-Model Forecast:**
  - 14-day rolling average, milestone markers, and shaded **BMI Classification Zones**.
  - Monthly weight lost bars, trailing 4-week velocity with healthy-pace band, and weekly loss moving average.
  - **Dynamic Forecast Horizon** (`6M`, `12M`, `18M`, `24M`, `30M`, `36M`, or custom `1–60` months) comparing Physiological Exponential Decay (with 95% confidence band), 60-day Momentum, Polynomial Degree 2 (Ridge), and Full-History Linear Regression, plus **30-day out-of-sample backtesting**, **Milestone ETAs**, and an interactive **What-If Simulator**.
- **GLP-1 (Ozempic / Mounjaro) Suite:**
  - Current medication & dose (`mg`) selector with **Next Dose Upgrade Window** forecast (`0.80` & `0.50 kg/wk` decay reset triggers).
  - **Weekly Shot Log & Injection Site Rotation Tracker** with auto-suggested least-recently-used site and next-shot countdown.
  - **Side-Effect & Appetite Journal** (nausea, fatigue, appetite control, energy) with trend chart.
- **Personal Health & Body Composition:**
  - **Goal Progress** with previous-log delta, **4-card KPI strip** (BMI, Body Fat, Muscle Mass, Total Body Water), and **Muscle Mass Preservation Monitor**.
  - **Adaptive TDEE, Muscle-Preserving Protein & Hydration Calculator** (Mifflin-St Jeor).
  - **Body Measurements & Non-Scale Victories** (waist, hip, chest, neck + Waist-to-Height Ratio).
  - **Private Offline Progress Photos** stored 100% locally in IndexedDB with an interactive **Before/After Comparison Slider**.
- **Tools & Data Portability:**
  - **Smart-Scale CSV Importer** (auto-detects Samsung Health, Apple Health, Google Fit, Withings, Renpho, and generic CSVs with preview) + CSV Export.
  - **1-Click Printable / PDF Clinician Progress Report**.
  - **PWA Shot-Day & Weigh-In Reminders** + **Offline-First Background Sync Queue**.

---

## How to Run the Online App (Web + Online Android APK)

### Prerequisites
- [Node.js](https://nodejs.org/) v18+ and npm v9+

### 1. Run Locally (Web Dashboard + Express API Backend)
```bash
git clone https://github.com/neutr0nslayer/Weight-Tracker.git
cd Weight-Tracker
npm install
npm run dev:all
```
- **Web Dashboard (Vite):** `http://localhost:3000`
- **Backend API (Express + SQLite):** `http://localhost:3001`

### 2. Connect the Online Android APK (`FitPulse-Pro-Online.apk`)
1. Start the backend on your PC (`npm run dev:all` or `npm run server`) or deploy it with Docker (`docker-compose up --build -d`).
2. Find your PC's local Wi-Fi IP address (e.g. run `ipconfig` on Windows → IPv4 Address, such as `192.168.1.2`), or use your hosted HTTPS server URL.
3. Make sure your Android phone is on the **same Wi-Fi network** (for local LAN) and Windows Firewall allows inbound TCP on port `3001` (or `8085` for Docker).
4. Open **FitPulse Pro Cloud** on your Android phone → tap **Log In / Sign Up** in the sidebar.
5. Enter your **Online Server URL** at the top of the auth modal:
   - Local PC dev server: `http://<YOUR_PC_IP>:3001` (e.g. `http://192.168.1.2:3001`)
   - Docker deployment: `http://<YOUR_SERVER_IP>:8085`
   - Cloud HTTPS deployment: `https://your-domain.com`
6. Sign up or log in — all records, goals, GLP-1 logs, symptoms, and measurements sync automatically whenever online (and queue locally when offline).

### 3. Docker Production Deployment
```bash
docker-compose up --build -d
```
- **Dashboard & API URL:** `http://localhost:8085`
- **SQLite Persistence:** Stored in the `fitpulse-data` Docker volume (`/app/data/health_tracker.db`).

---

## Rebuilding the Android APKs

```powershell
# 1. Offline APK (no auth, local profiles + optional 4-digit PIN)
npm run build:mobile
npx cap sync android
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
cd android; .\gradlew.bat assembleDebug

# 2. Online Cloud APK (connected to backend API)
npm run build:mobile-online
# Copy dist-mobile-online -> android-online/app/src/main/assets/public, then:
cd android-online; .\gradlew.bat assembleDebug
```

---

## API Endpoints Summary

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Register a new account |
| `POST` | `/api/auth/login` | Authenticate & issue JWT token |
| `GET` | `/api/auth/me` | Fetch active user profile |
| `PUT` | `/api/auth/settings` | Update display name, default height, unit system |
| `GET` / `POST` | `/api/records` | List or upsert weight & body composition records |
| `DELETE` | `/api/records/:id` | Delete a weight record |
| `POST` | `/api/records/import` | Bulk import CSV records |
| `GET` / `PUT` | `/api/goal` | Fetch or update weight goal |
| `GET` / `PUT` | `/api/extras` | Sync GLP-1 medication profile, shots, symptoms, measurements, reminders & TDEE |

---

## License

MIT License — see [LICENSE](LICENSE).
