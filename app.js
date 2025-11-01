// Import Required Modules
const express = require('express');       // Express framework for server creation
const path = require('path');             // For handling file paths
const dotenv = require('dotenv');         // To load environment variables
const session = require('express-session');
const connectDB = require('./db/connect'); // Import MongoDB connection function
const authRoutes = require('./routes/authRoutes')

// Load Environment Variables
// This loads variables from your .env file (like PORT and MONGO_URI)
dotenv.config();

// Initialize Express App
const app = express();

// Middleware Setup
// Serve static files (CSS, JS, images, HTML) from the "public" folder
const ensureAuthenticated = require('./middlewares/authMiddleware');

app.use(express.static(path.join(__dirname, 'public')));

// Parse form data submitted from HTML forms
app.use(express.urlencoded({ extended: true }));

// Parse JSON data (useful for API endpoints)
app.use(express.json());


// Connect to MongoDB
connectDB(process.env.MONGO_URI);

// Protect the dashboard route
app.get('/', ensureAuthenticated, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});


// --- Session Setup ---
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'supersecretkey',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // set to true if using HTTPS
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24, // 1 day
    },
  })
);

// Routes
app.use('/api/auth', authRoutes);


// Login page route
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Signup page route
app.get('/signup', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'signup.html'));
});

// Start the Server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running at: http://localhost:${PORT}`);
});
