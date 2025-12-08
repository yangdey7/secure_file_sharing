const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const cookieParser = require('cookie-parser');

dotenv.config();

const app = express();      // ✅ app must be created first

// Middleware
app.use(cookieParser());    // ✅ Now this works
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Public frontend (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, 'public')));

// Serve user-uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Connect MongoDB
mongoose.connect(process.env.MONGO_URI, { 
    useNewUrlParser: true, 
    useUnifiedTopology: true 
})
.then(() => console.log('MongoDB connected'))
.catch(err => console.error(err));

// Routes
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const fileRoutes = require('./routes/fileRoutes');

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use('/api/files', fileRoutes);

app.use("/api/folders", require("./routes/folderRoutes"));

// Default route — load login.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
