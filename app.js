// Import Required Modules
const express = require('express');       // Express framework for server creation
const path = require('path');             // For handling file paths
const dotenv = require('dotenv');         // To load environment variables
const connectDB = require('./db/connect'); // Import MongoDB connection function


// Load Environment Variables
// This loads variables from your .env file (like PORT and MONGO_URI)
dotenv.config();

// Initialize Express App
const app = express();

// Middleware Setup
// Serve static files (CSS, JS, images, HTML) from the "public" folder
// This allows direct access to files like public/login.html, public/js/signup.js, etc.
app.use(express.static(path.join(__dirname, 'public')));

// Parse form data submitted from HTML forms
app.use(express.urlencoded({ extended: true }));

// Parse JSON data (useful for API endpoints)
app.use(express.json());


// Connect to MongoDB
connectDB(process.env.MONGO_URI);


// Homepage route (index.html)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Login page route
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Signup page route
app.get('/signup', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'signup.html'));
});

// ============================
// Start the Server
// ============================
// Use PORT from .env if available, otherwise use 3000
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running at: http://localhost:${PORT}`);
});
