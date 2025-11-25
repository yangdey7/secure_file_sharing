const express = require('express');
const router = express.Router();
const protect = require('../middleware/auth');
const { uploadFile } = require('../controllers/fileController');

// Example file upload route (will implement controller later)
router.post('/upload', protect, uploadFile);

module.exports = router;
