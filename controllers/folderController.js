const Folder = require("../models/Folder");
const File = require("../models/File");
const fs = require("fs");        // ← add this
const path = require("path");    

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
// exports.renameFolder = async (req, res) => {
//     try {
//         const folder = await Folder.findById(req.params.id);
//         if (!folder) return res.status(404).json({ message: "Folder not found" });

//         // Optional: restrict access to owner/admin
//         if (req.user.role !== 'admin' && folder.user.toString() !== req.user._id.toString())
//             return res.status(403).json({ message: 'Access denied' });

//         const { name } = req.body;
//         if (!name) return res.status(400).json({ message: "New folder name is required" });

//         // Current folder path on disk
//         const oldPath = folder.path; 
//         const newFolderName = name.replace(/\s+/g, "_");
//         const newPath = path.join(path.dirname(oldPath), newFolderName);

//         // Rename folder on disk
//         if (fs.existsSync(oldPath)) {
//             fs.renameSync(oldPath, newPath);
//         }

//         // Update folder DB
//         folder.name = name;
//         folder.path = newPath;
//         await folder.save();

//         // Update all files inside this folder with new paths
//         const filesInFolder = await File.find({ folder: folder._id });
//         for (const file of filesInFolder) {
//             const fileOldPath = file.path;
//             const fileNewPath = path.join(newPath, path.basename(fileOldPath));
//             if (fs.existsSync(fileOldPath)) {
//                 fs.renameSync(fileOldPath, fileNewPath);
//             }
//             file.path = fileNewPath;
//             await file.save();
//         }

//         res.json({ message: "Folder renamed successfully", folder });

//     } catch (error) {
//         console.error("Rename folder error:", error);
//         res.status(500).json({ message: "Server error", error: error.message });
//     }
// };


// -------------------- RENAME FOLDER --------------------
exports.renameFolder = async (req, res) => {
    try {
        const folderId = req.params.id;
        const { name: newName } = req.body;

        if (!newName) {
            return res.status(400).json({ message: "New folder name is required" });
        }

        // Find folder
        const folder = await Folder.findById(folderId);
        if (!folder) return res.status(404).json({ message: "Folder not found" });

        // Ensure the folder belongs to the user (unless admin)
        if (req.user.role !== "admin" && folder.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Access denied" });
        }

        // Build old and new paths
        const userBasePath = path.join(__dirname, "../uploads", folder.user.toString());
        const oldFolderPath = path.join(userBasePath, folder.name);
        const newFolderPath = path.join(userBasePath, newName);

        // Rename folder on disk
        if (fs.existsSync(oldFolderPath)) {
            fs.renameSync(oldFolderPath, newFolderPath);
        }

        // Update folder name in DB
        folder.name = newName;
        await folder.save();

        // Update all files inside the folder recursively
        const updateFilePaths = async (folderId, oldPathPrefix, newPathPrefix) => {
            // Update files directly in this folder
            const files = await File.find({ folder: folderId });
            for (let file of files) {
                const relativeFilePath = path.relative(oldPathPrefix, file.path); // get relative path
                const updatedPath = path.join(newPathPrefix, relativeFilePath);
                file.path = updatedPath;
                await file.save();
            }

            // Update subfolders recursively
            const subfolders = await Folder.find({ parent: folderId });
            for (let sub of subfolders) {
                const oldSubPath = path.join(oldPathPrefix, sub.name);
                const newSubPath = path.join(newPathPrefix, sub.name);
                await updateFilePaths(sub._id, oldSubPath, newSubPath);
            }
        };

        await updateFilePaths(folder._id, oldFolderPath, newFolderPath);

        res.json({ message: "Folder renamed successfully", folder });
    } catch (err) {
        console.error("Rename folder error:", err);
        res.status(500).json({ message: "Server error", error: err.message });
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
