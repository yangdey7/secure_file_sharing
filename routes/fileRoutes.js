const express = require('express');
const router = express.Router();
const protect = require('../middleware/auth');
const upload = require('../middleware/fileValidator');
const { uploadFile } = require('../controllers/fileController');

router.post('/upload', protect, upload.single('file'), uploadFile);

module.exports = router;
