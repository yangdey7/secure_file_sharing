const express = require('express');
const router = express.Router();

const { upload, scanFile } = require('../middleware/uploadMiddleware');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const {
    uploadFile,
    getUserFiles,
    getAllFiles,
    deleteFile,
    downloadFile
} = require('../controllers/fileController');

// USER ROUTES
router.post(
    '/upload',
    protect,
    upload.single('file'), // upload
    scanFile,              // virus scan
    uploadFile             // save to DB
);

router.get('/myfiles', protect, getUserFiles);
router.get('/download/:id', protect, downloadFile);
router.delete('/:id', protect, deleteFile); // owner/admin

// ADMIN ROUTE
router.get('/', protect, adminOnly, getAllFiles);

module.exports = router;
