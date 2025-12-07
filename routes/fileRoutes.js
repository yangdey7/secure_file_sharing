const express = require('express');
const router = express.Router();

// Updated middleware import — no more "clam"
const { upload, scanFile } = require('../middleware/uploadMiddleware');

const {
    uploadFile,
    getUserFiles,
    getAllFiles,
    deleteFile,
    downloadFile
} = require('../controllers/fileController');

const { protect, adminOnly } = require('../middleware/authMiddleware');

// USER ROUTES
router.post(
    '/upload',
    protect,
    upload.single('file'),   // 1. Upload file
    scanFile,                // 2. Scan uploaded file for viruses
    uploadFile               // 3. Save file record in DB
);

router.get('/myfiles', protect, getUserFiles);
router.get('/download/:id', protect, downloadFile);
router.delete('/:id', protect, deleteFile); // only owner or admin

// ADMIN ROUTES
router.get('/', protect, adminOnly, getAllFiles);

module.exports = router;
