// server.js
const express = require('express');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');

const app = express();
const PORT = 3000;

// ==== FILE PATHS ====
const USERS_FILE = path.join(__dirname, 'data', 'users.json');
const ORDERS_FILE = path.join(__dirname, 'data', 'orders.json');

// ==== MIDDLEWARE ====
app.use(express.json());
app.use(cookieParser());

// ⚠️ CORS disabled for local dev (same origin: localhost:3000)
// If you ever host frontend separately (e.g., Netlify → backend), re-enable with proper domain.
// const cors = require('cors');
// app.use(cors({
//   origin: 'http://localhost:3000',
//   credentials: true,
//   methods: ['GET', 'POST', 'OPTIONS'],
//   allowedHeaders: ['Content-Type'],
// }));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// ==== HELPERS ====
function loadUsers() {
  if (!fs.existsSync(USERS_FILE)) return [];
  return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
}

function loadOrders() {
  if (!fs.existsSync(ORDERS_FILE)) return [];
  return JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8'));
}

function saveOrders(orders) {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
}

// ==== AUTH MIDDLEWARE ====
function requireAuth(req, res, next) {
  const token = req.cookies.authToken;
  if (!token) return res.status(401).json({ message: 'Unauthorized: Missing token' });

  try {
    const decoded = jwt.verify(token, 'supersecretkey');
    req.user = decoded;
    next();
  } catch (err) {
    console.error('JWT verify error:', err.message);
    res.status(401).json({ message: 'Unauthorized: Invalid token' });
  }
}

// ==== ROUTES ====

// ✅ LOGIN
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const users = loadUsers();
  const user = users.find(u => u.email === email);

  if (!user) {
    return res.status(401).json({ success: false, message: 'User not found' });
  }

  const match = await bcrypt.compare(password, user.password);
  console.log(`Comparing ${password} with ${user.password} -> ${match}`);

  if (!match) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  // ✅ Create JWT
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    'supersecretkey',
    { expiresIn: '1h' }
  );

  // ✅ Set cookie properly for localhost
  res.cookie('authToken', token, {
    httpOnly: true,
    sameSite: 'lax', // ✅ use 'lax' for local dev
    secure: false,   // ✅ false for HTTP localhost
    path: '/',
    maxAge: 60 * 60 * 1000, // 1 hour
  });

  console.log(`✅ Logged in: ${user.email}`);
  res.json({ success: true, role: user.role });
});

// ✅ CHECK SESSION
app.get('/api/auth/check', (req, res) => {
  const token = req.cookies.authToken;
  if (!token) {
    console.warn('No token in cookies');
    return res.status(401).json({ message: 'No token' });
  }

  try {
    const decoded = jwt.verify(token, 'supersecretkey');
    console.log('✅ Token verified for:', decoded.email);
    res.json(decoded);
  } catch (err) {
    console.error('JWT error:', err.message);
    res.status(401).json({ message: 'Invalid token' });
  }
});

// ✅ LOGOUT
app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('authToken', {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    path: '/',
  });
  console.log('🔒 User logged out, cookie cleared');
  res.json({ success: true });
});

// ✅ ORDERS API (Protected)
app.get('/api/orders', requireAuth, (req, res) => {
  const orders = loadOrders();
  res.json(orders);
});

app.post('/api/orders', requireAuth, (req, res) => {
  const orders = loadOrders();
  const newOrder = {
    id: 'O' + Date.now().toString(36),
    ...req.body,
    createdBy: req.user.email,
  };
  orders.push(newOrder);
  saveOrders(orders);
  res.json(newOrder);
});

// ✅ FALLBACK → LOGIN PAGE
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// ==== START SERVER ====
app.listen(PORT, () => {
  console.log(`🚀 FastShip running at http://localhost:${PORT}`);
  console.log('✅ Default logins:');
  console.log('   owner@fastship.local / owner456');
  console.log('   staff@fastship.local / staff456');
});

/*
====================
🌐 PRODUCTION NOTES
====================
When you deploy (e.g., Vercel, Render, or HTTPS):
1. Re-enable the CORS block above with your frontend’s real URL.
2. Change cookie settings:
   sameSite: 'none',
   secure: true,
3. Use environment variable for JWT secret:
   process.env.JWT_SECRET
*/
