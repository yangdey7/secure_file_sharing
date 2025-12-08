const Folder = require("../models/Folder");
const File = require("../models/File");

// -------------------- CREATE FOLDER --------------------
exports.createFolder = async (req, res) => {
    try {
        const { name, parent } = req.body;

        const folder = await Folder.create({
            name,
            parent: parent || null,
            user: req.user._id
        });

        res.status(201).json({ message: "Folder created", folder });

    } catch (error) {
        console.error("Create folder error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// -------------------- GET ROOT FOLDER CONTENTS --------------------
exports.getRootFolders = async (req, res) => {
    try {
        const folderId = null; // root folder

        const folders = await Folder.find({
            parent: null,
            user: req.user._id
        });

        const files = await File.find({
            folder: null,
            user: req.user._id
        });

        res.json({
            folderId,
            folders,
            files
        });

    } catch (error) {
        console.error("Get root folder error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// -------------------- GET CONTENTS OF A SPECIFIC FOLDER --------------------
exports.getFolderContents = async (req, res) => {
    try {
        const folderId = req.params.id;

        const folders = await Folder.find({
            parent: folderId,
            user: req.user._id
        });

        const files = await File.find({
            folder: folderId,
            user: req.user._id
        });

        res.json({
            folderId,
            folders,
            files
        });

    } catch (error) {
        console.error("Get folder contents error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// -------------------- RENAME FOLDER --------------------
exports.renameFolder = async (req, res) => {
    try {
        const folder = await Folder.findById(req.params.id);

        if (!folder) return res.status(404).json({ message: "Folder not found" });
        if (folder.user.toString() !== req.user._id.toString())
            return res.status(403).json({ message: "Access denied" });

        folder.name = req.body.newName;
        await folder.save();

        res.json({ message: "Folder renamed", folder });

    } catch (error) {
        console.error("Rename folder error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// -------------------- DELETE FOLDER RECURSIVELY --------------------
exports.deleteFolder = async (req, res) => {
    try {
        const folder = await Folder.findById(req.params.id);
        if (!folder) return res.status(404).json({ message: "Folder not found" });

        if (folder.user.toString() !== req.user._id.toString())
            return res.status(403).json({ message: "Access denied" });

        async function deleteRecursive(folderId) {
            const subFolders = await Folder.find({ parent: folderId });

            for (const sub of subFolders) {
                await deleteRecursive(sub._id);
            }

            // Delete files
            const files = await File.find({ folder: folderId });
            const fs = require("fs");
            const path = require("path");

            for (const f of files) {
                const filePath = path.resolve(f.path);
                if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
                await f.deleteOne();
            }

            await Folder.findByIdAndDelete(folderId);
        }

        await deleteRecursive(folder._id);

        res.json({ message: "Folder and contents deleted" });

    } catch (error) {
        console.error("Delete folder error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};
