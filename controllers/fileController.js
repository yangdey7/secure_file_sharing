const File = require('../models/File');
const fs = require('fs');
const path = require('path');

// -------------------- UPLOAD FILE --------------------
exports.uploadFile = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        // File is already scanned in scanFile middleware
        const file = await File.create({
            filename: req.file.filename,
            originalName: req.file.originalname,
            mimeType: req.file.mimetype,
            size: req.file.size,
            path: req.file.path,
            user: req.user._id
        });

        res.status(201).json({
            message: 'File uploaded successfully',
            file
        });

    } catch (error) {
        console.error("Upload error:", error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// -------------------- DOWNLOAD FILE --------------------
exports.downloadFile = async (req, res) => {
    try {
        const file = await File.findById(req.params.id);
        if (!file) return res.status(404).json({ message: 'File not found' });

        // Access control: owner or admin
        if (req.user.role !== 'admin' && file.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Access denied' });
        }

        res.download(path.resolve(file.path), file.originalName);

    } catch (error) {
        console.error("Download error:", error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// -------------------- GET USER FILES --------------------
exports.getUserFiles = async (req, res) => {
    try {
        const files = await File.find({ user: req.user._id });
        res.json({ count: files.length, files });
    } catch (error) {
        console.error("Get user files error:", error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// -------------------- ADMIN: GET ALL FILES --------------------
exports.getAllFiles = async (req, res) => {
    try {
        const files = await File.find().populate('user', 'username email role');
        res.json({ count: files.length, files });
    } catch (error) {
        console.error("Get all files error:", error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// -------------------- DELETE FILE --------------------
exports.deleteFile = async (req, res) => {
    try {
        const file = await File.findById(req.params.id);
        if (!file) return res.status(404).json({ message: 'File not found' });

        // Access control: owner or admin
        if (req.user.role !== 'admin' && file.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Access denied' });
        }

        // Delete file from disk (safe)
        const filePath = path.resolve(file.path);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        await file.deleteOne();

        res.json({ message: 'File deleted successfully' });

    } catch (error) {
        console.error("Delete error:", error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
