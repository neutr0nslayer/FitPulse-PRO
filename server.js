import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import sqlite3 from 'sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'fitpulse_pro_secret_jwt_key_2026';

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'health_tracker.db');
const db = new sqlite3.Database(dbPath);

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Database Initialization
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      default_height_cm REAL DEFAULT 178.0,
      unit_preference TEXT DEFAULT 'kg',
      created_at TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS records (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      start_time TEXT NOT NULL,
      weight REAL NOT NULL,
      height REAL,
      body_fat REAL,
      body_fat_mass REAL,
      muscle_mass REAL,
      skeletal_muscle_mass REAL,
      fat_free_mass REAL,
      basal_metabolic_rate REAL,
      total_body_water REAL,
      comment TEXT,
      bmi REAL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS goals (
      user_id TEXT PRIMARY KEY,
      start_weight REAL NOT NULL,
      target_weight REAL NOT NULL,
      start_date TEXT NOT NULL,
      target_date TEXT,
      unit TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS user_extras (
      user_id TEXT PRIMARY KEY,
      data_json TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Seed Demo User if empty
  db.get("SELECT COUNT(*) as count FROM users", async (err, row) => {
    if (!err && row.count === 0) {
      const demoId = 'user-demo-001';
      const hashedPassword = await bcrypt.hash('password123', 10);
      const createdAt = new Date().toISOString();

      db.run(
        `INSERT INTO users (id, name, email, password_hash, default_height_cm, unit_preference, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [demoId, 'Alex Morgan', 'demo@fitpulse.pro', hashedPassword, 178.0, 'kg', createdAt]
      );

      db.run(
        `INSERT INTO goals (user_id, start_weight, target_weight, start_date, target_date, unit, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [demoId, 186.0, 90.0, '2026-03-01', '2026-12-31', 'kg', createdAt]
      );

      console.log('Centralized SQLite database initialized with Demo User (demo@fitpulse.pro / password123)');
    }
  });
});

// Middleware: Verify JWT Authentication Token
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'Access token required' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = user;
    next();
  });
}

// Auth API Routes
app.post('/api/auth/signup', async (req, res) => {
  const { name, email, password, defaultHeightCm, unitPreference, startWeight, targetWeight } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const heightVal = parseFloat(defaultHeightCm) || 178.0;
  const unitVal = unitPreference === 'lbs' ? 'lbs' : 'kg';
  const startWeightInput = startWeight !== undefined && startWeight !== '' ? parseFloat(startWeight) : (unitVal === 'lbs' ? 185.0 : 85.0);
  const targetWeightInput = targetWeight !== undefined && targetWeight !== '' ? parseFloat(targetWeight) : (unitVal === 'lbs' ? 165.0 : 75.0);

  db.get("SELECT id FROM users WHERE email = ?", [normalizedEmail], async (err, row) => {
    if (err) return res.status(500).json({ error: 'Database query failed' });
    if (row) return res.status(400).json({ error: 'User with this email already exists' });

    try {
      const userId = 'usr-' + Date.now();
      const passwordHash = await bcrypt.hash(password, 10);
      const createdAt = new Date().toISOString();

      db.run(
        `INSERT INTO users (id, name, email, password_hash, default_height_cm, unit_preference, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [userId, name.trim(), normalizedEmail, passwordHash, heightVal, unitVal, createdAt],
        function (err) {
          if (err) return res.status(500).json({ error: 'Failed to create user account' });

          // Initialize goal with user's starting and target weights
          db.run(
            `INSERT INTO goals (user_id, start_weight, target_weight, start_date, target_date, unit, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [userId, startWeightInput, targetWeightInput, new Date().toISOString().split('T')[0], '2026-12-31', unitVal, createdAt]
          );

          // Convert weight to kg for base storage in records
          const startWeightKg = unitVal === 'lbs' ? parseFloat((startWeightInput / 2.20462).toFixed(1)) : parseFloat(startWeightInput.toFixed(1));
          const heightMeters = heightVal / 100;
          const bmi = parseFloat((startWeightKg / (heightMeters * heightMeters)).toFixed(1));
          const formattedTime = new Date().toISOString().replace('T', ' ').substring(0, 19) + '.000';

          // Insert initial baseline record for the user
          db.run(
            `INSERT INTO records (id, user_id, start_time, weight, height, bmi, comment, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [`rec-${Date.now()}`, userId, formattedTime, startWeightKg, heightVal, bmi, 'Initial Baseline Weight', createdAt]
          );

          const user = { id: userId, name: name.trim(), email: normalizedEmail, defaultHeightCm: heightVal, unitPreference: unitVal };
          const token = jwt.sign({ userId, email: normalizedEmail }, JWT_SECRET, { expiresIn: '30d' });

          return res.status(201).json({ token, user });
        }
      );
    } catch (e) {
      return res.status(500).json({ error: 'Server error creating account' });
    }
  });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const normalizedEmail = email.toLowerCase().trim();

  db.get("SELECT * FROM users WHERE email = ?", [normalizedEmail], async (err, userRow) => {
    if (err) return res.status(500).json({ error: 'Database query failed' });
    if (!userRow) return res.status(401).json({ error: 'Invalid email or password' });

    const validPassword = await bcrypt.compare(password, userRow.password_hash);
    if (!validPassword) return res.status(401).json({ error: 'Invalid email or password' });

    const user = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      defaultHeightCm: userRow.default_height_cm || 178.0,
      unitPreference: userRow.unit_preference || 'kg'
    };

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '30d' });
    return res.json({ token, user });
  });
});

app.get('/api/auth/me', authenticateToken, (req, res) => {
  db.get("SELECT id, name, email, default_height_cm, unit_preference FROM users WHERE id = ?", [req.user.userId], (err, row) => {
    if (err || !row) return res.status(404).json({ error: 'User not found' });
    res.json({
      id: row.id,
      name: row.name,
      email: row.email,
      defaultHeightCm: row.default_height_cm || 178.0,
      unitPreference: row.unit_preference || 'kg'
    });
  });
});

app.put('/api/auth/settings', authenticateToken, (req, res) => {
  const { defaultHeightCm, unitPreference, name } = req.body;

  db.get("SELECT * FROM users WHERE id = ?", [req.user.userId], (err, userRow) => {
    if (err || !userRow) return res.status(404).json({ error: 'User not found' });

    const newHeight = defaultHeightCm !== undefined ? parseFloat(defaultHeightCm) : userRow.default_height_cm;
    const newUnit = unitPreference !== undefined ? unitPreference : userRow.unit_preference;
    const newName = name !== undefined ? name.trim() : userRow.name;

    db.run(
      "UPDATE users SET name = ?, default_height_cm = ?, unit_preference = ? WHERE id = ?",
      [newName, newHeight, newUnit, req.user.userId],
      function (err) {
        if (err) return res.status(500).json({ error: 'Failed to update settings' });
        res.json({
          id: req.user.userId,
          name: newName,
          email: userRow.email,
          defaultHeightCm: newHeight,
          unitPreference: newUnit
        });
      }
    );
  });
});

// Records API Routes
app.get('/api/records', authenticateToken, (req, res) => {
  db.all("SELECT * FROM records WHERE user_id = ? ORDER BY start_time ASC", [req.user.userId], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Failed to fetch records' });

    const records = rows.map(r => ({
      id: r.id,
      startTime: r.start_time,
      weight: r.weight,
      height: r.height || undefined,
      bodyFat: r.body_fat || undefined,
      bodyFatMass: r.body_fat_mass || undefined,
      muscleMass: r.muscle_mass || undefined,
      skeletalMuscleMass: r.skeletal_muscle_mass || undefined,
      fatFreeMass: r.fat_free_mass || undefined,
      basalMetabolicRate: r.basal_metabolic_rate || undefined,
      totalBodyWater: r.total_body_water || undefined,
      comment: r.comment || undefined,
      bmi: r.bmi || undefined
    }));

    res.json(records);
  });
});

app.post('/api/records', authenticateToken, (req, res) => {
  const r = req.body;
  if (!r || !r.startTime || !r.weight) {
    return res.status(400).json({ error: 'Record startTime and weight are required' });
  }

  const recId = r.id || 'rec-' + Date.now();
  const createdAt = new Date().toISOString();

  db.run(
    `INSERT INTO records (
      id, user_id, start_time, weight, height, body_fat, body_fat_mass, muscle_mass,
      skeletal_muscle_mass, fat_free_mass, basal_metabolic_rate, total_body_water, comment, bmi, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      start_time = excluded.start_time,
      weight = excluded.weight,
      height = excluded.height,
      body_fat = excluded.body_fat,
      muscle_mass = excluded.muscle_mass,
      total_body_water = excluded.total_body_water,
      comment = excluded.comment,
      bmi = excluded.bmi`,
    [
      recId,
      req.user.userId,
      r.startTime,
      r.weight,
      r.height || null,
      r.bodyFat || null,
      r.bodyFatMass || null,
      r.muscleMass || null,
      r.skeletalMuscleMass || null,
      r.fatFreeMass || null,
      r.basalMetabolicRate || null,
      r.totalBodyWater || null,
      r.comment || null,
      r.bmi || null,
      createdAt
    ],
    function (err) {
      if (err) return res.status(500).json({ error: 'Failed to save record' });
      res.status(201).json({ ...r, id: recId });
    }
  );
});

app.delete('/api/records/:id', authenticateToken, (req, res) => {
  db.run("DELETE FROM records WHERE id = ? AND user_id = ?", [req.params.id, req.user.userId], function (err) {
    if (err) return res.status(500).json({ error: 'Failed to delete record' });
    res.json({ success: true, deletedId: req.params.id });
  });
});

app.post('/api/records/import', authenticateToken, (req, res) => {
  const newRecords = req.body;
  if (!Array.isArray(newRecords)) {
    return res.status(400).json({ error: 'Array of records expected' });
  }

  const userId = req.user.userId;
  const createdAt = new Date().toISOString();

  db.serialize(() => {
    const stmt = db.prepare(`
      INSERT INTO records (
        id, user_id, start_time, weight, height, body_fat, body_fat_mass, muscle_mass,
        skeletal_muscle_mass, fat_free_mass, basal_metabolic_rate, total_body_water, comment, bmi, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    newRecords.forEach((r, idx) => {
      const recId = r.id || `imp-${Date.now()}-${idx}`;
      stmt.run([
        recId,
        userId,
        r.startTime,
        r.weight,
        r.height || null,
        r.bodyFat || null,
        r.bodyFatMass || null,
        r.muscleMass || null,
        r.skeletalMuscleMass || null,
        r.fatFreeMass || null,
        r.basalMetabolicRate || null,
        r.totalBodyWater || null,
        r.comment || null,
        r.bmi || null,
        createdAt
      ]);
    });

    stmt.finalize((err) => {
      if (err) return res.status(500).json({ error: 'Failed to import records' });
      res.json({ success: true, count: newRecords.length });
    });
  });
});

// Goals API Routes
app.get('/api/goal', authenticateToken, (req, res) => {
  db.get("SELECT * FROM goals WHERE user_id = ?", [req.user.userId], (err, row) => {
    if (err || !row) {
      // Default goal fallback
      return res.json({
        startWeight: 186.0,
        targetWeight: 90.0,
        startDate: '2026-03-01',
        targetDate: '2026-12-31',
        unit: 'kg'
      });
    }
    res.json({
      startWeight: row.start_weight,
      targetWeight: row.target_weight,
      startDate: row.start_date,
      targetDate: row.target_date || undefined,
      unit: row.unit
    });
  });
});

app.put('/api/goal', authenticateToken, (req, res) => {
  const g = req.body;
  if (!g || !g.startWeight || !g.targetWeight || !g.startDate) {
    return res.status(400).json({ error: 'Missing required goal parameters' });
  }

  const updatedAt = new Date().toISOString();

  db.run(
    `INSERT INTO goals (user_id, start_weight, target_weight, start_date, target_date, unit, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       start_weight = excluded.start_weight,
       target_weight = excluded.target_weight,
       start_date = excluded.start_date,
       target_date = excluded.target_date,
       unit = excluded.unit,
       updated_at = excluded.updated_at`,
    [req.user.userId, g.startWeight, g.targetWeight, g.startDate, g.targetDate || null, g.unit || 'kg', updatedAt],
    function (err) {
      if (err) return res.status(500).json({ error: 'Failed to save weight goal' });
      res.json(g);
    }
  );
});

// User Extras (GLP-1 Profile, Shots, Symptoms, Measurements, Reminders, TDEE)
app.get('/api/extras', authenticateToken, (req, res) => {
  db.get("SELECT data_json FROM user_extras WHERE user_id = ?", [req.user.userId], (err, row) => {
    if (err) return res.status(500).json({ error: 'Failed to fetch user extras' });
    if (!row) return res.json(null);
    try {
      res.json(JSON.parse(row.data_json));
    } catch {
      res.json(null);
    }
  });
});

app.put('/api/extras', authenticateToken, (req, res) => {
  const payload = req.body;
  if (!payload || typeof payload !== 'object') {
    return res.status(400).json({ error: 'Invalid extras payload' });
  }
  const updatedAt = new Date().toISOString();
  const dataJson = JSON.stringify(payload);
  db.run(
    `INSERT INTO user_extras (user_id, data_json, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       data_json = excluded.data_json,
       updated_at = excluded.updated_at`,
    [req.user.userId, dataJson, updatedAt],
    function (err) {
      if (err) return res.status(500).json({ error: 'Failed to save user extras' });
      res.json(payload);
    }
  );
});

// Fallback 404 handler for unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: `API route ${req.method} ${req.originalUrl} not found` });
});

// Serve static frontend assets if dist folder exists (e.g. Docker / Production)
const distPath = path.join(__dirname, 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.use((req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`FitPulse Centralized API Backend running on http://localhost:${PORT}`);
});
