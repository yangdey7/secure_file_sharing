const File = require('../models/File');
const fs = require('fs');
const path = require('path');

// -------------------- UPLOAD FILE --------------------
exports.uploadFile = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

        const file = await File.create({
            filename: req.file.filename,
            originalName: req.file.originalname,
            mimeType: req.file.mimetype,
            size: req.file.size,
            path: req.file.path,
            user: req.user._id,
            folder: req.body.folder || null // <-- added
        });


        res.status(201).json({ message: 'File uploaded successfully', file });
    } catch (error) {
        console.error("Upload error:", error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// -------------------- DOWNLOAD / VIEW FILE --------------------
exports.downloadFile = async (req, res) => {
    try {
        const file = await File.findById(req.params.id);
        if (!file) return res.status(404).json({ message: 'File not found' });
        if (req.user.role !== 'admin' && file.user.toString() !== req.user._id.toString())
            return res.status(403).json({ message: 'Access denied' });

        const filePath = path.resolve(file.path);

        // Check if user wants to view inline
        const disposition = req.query.inline === 'true' ? 'inline' : 'attachment';
        res.setHeader('Content-Disposition', `${disposition}; filename="${file.originalName}"`);

        res.sendFile(filePath, (err) => {
            if (err) {
                console.error("File send error:", err);
                res.status(500).json({ message: 'Server error', error: err.message });
            }
        });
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

// -------------------- CREATE TEXT FILE --------------------
exports.createTextFile = async (req, res) => {
    try {
        const { filename, content, folder } = req.body;

        if (!filename) {
            return res.status(400).json({ message: "Filename is required" });
        }

        const userFolderPath = path.join(__dirname, "../uploads", req.user._id.toString());
        const folderPath = folder
            ? path.join(userFolderPath, folder.toString())
            : userFolderPath;

        // Ensure folder exists
        if (!fs.existsSync(folderPath)) {
            fs.mkdirSync(folderPath, { recursive: true });
        }

        const safeName = filename.replace(/\s+/g, "_");
        const filePath = path.join(folderPath, safeName);

        // Write content into the file
        fs.writeFileSync(filePath, content || "");

        // Save to DB
        const newFile = await File.create({
            filename: safeName,
            originalName: filename,
            mimeType: "text/plain",
            size: Buffer.byteLength(content || "", "utf8"),
            path: filePath,
            user: req.user._id,
            folder: folder || null
        });

        res.status(201).json({
            message: "File created successfully",
            file: newFile
        });

    } catch (error) {
        console.error("Create file error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// -------------------- RENAME FILE --------------------
exports.renameFile = async (req, res) => {
    try {
        const file = await File.findById(req.params.id);
        if (!file) return res.status(404).json({ message: 'File not found' });

        if (req.user.role !== 'admin' && file.user.toString() !== req.user._id.toString())
            return res.status(403).json({ message: 'Access denied' });

        const { name } = req.body;
        if (!name) return res.status(400).json({ message: "New name is required" });

        // Generate new safe filename (preserve extension)
        const ext = path.extname(file.filename); 
        const safeName = name.replace(/\s+/g, "_") + ext;

        const oldPath = file.path;
        const newPath = path.join(path.dirname(oldPath), safeName);

        // Rename file on disk
        if (fs.existsSync(oldPath)) {
            fs.renameSync(oldPath, newPath);
        }

        // Update DB
        file.originalName = name;
        file.filename = safeName;
        file.path = newPath;
        await file.save();

        res.json({ message: "File renamed successfully", file });

    } catch (error) {
        console.error("Rename file error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};


// -------------------- DELETE FILE --------------------
exports.deleteFile = async (req, res) => {
    try {
        const file = await File.findById(req.params.id);
        if (!file) return res.status(404).json({ message: 'File not found' });
        if (req.user.role !== 'admin' && file.user.toString() !== req.user._id.toString())
            return res.status(403).json({ message: 'Access denied' });

        const filePath = path.resolve(file.path);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

        await file.deleteOne();
        res.json({ message: 'File deleted successfully' });
    } catch (error) {
        console.error("Delete error:", error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
