const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const app = express();

// Middleware
app.use(cookieParser());

// Minimal body parsing without charset enforcement (avoids 415 in tests)
app.use((req, res, next) => {
  const ct = (req.headers['content-type'] || '').toLowerCase();

  // Let multer handle multipart uploads untouched
  if (ct.startsWith('multipart/form-data')) return next();

  let data = '';
  req.on('data', chunk => { data += chunk; });
  req.on('end', () => {
    if (ct.includes('application/json')) {
      try { req.body = data ? JSON.parse(data) : {}; }
      catch { req.body = {}; }
    } else if (ct.includes('application/x-www-form-urlencoded')) {
      req.body = Object.fromEntries(new URLSearchParams(data));
    } else {
      req.body = {};
    }
    next();
  });
});

// Static assets (served from project root)
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Routes
const authRoutes = require('../routes/authRoutes');
const userRoutes = require('../routes/userRoutes');
const fileRoutes = require('../routes/fileRoutes');
const folderRoutes = require('../routes/folderRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/folders', folderRoutes);

// Default route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'login.html'));
});

module.exports = app;

