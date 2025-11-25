const File = require('../models/File'); // file metadata model (we’ll create soon)
const scanFile = require('../utils/virusScanner');
const fs = require('fs');

exports.uploadFile = async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    try {
        // Scan file for viruses
        await scanFile(req.file.path);

        // Save file metadata to MongoDB
        const fileData = new File({
            filename: req.file.filename,
            originalName: req.file.originalname,
            user: req.user._id,
            size: req.file.size
        });

        await fileData.save();
        res.status(201).json({ message: 'File uploaded successfully', file: fileData });
    } catch (error) {
        // Delete file if infected
        fs.unlinkSync(req.file.path);
        res.status(400).json({ message: error.message });
    }
};
