const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const upload = require('../middleware/fileValidator');
const { uploadFile } = require('../controllers/fileController');

// router.post('/upload', protect, upload.single('file'), uploadFile);

router.post('/upload', protect, (req, res, next) => {
    console.log('req.body:', req.body);
    console.log('req.file:', req.file);
    next();
}, upload.single('file'), uploadFile);


module.exports = router;
