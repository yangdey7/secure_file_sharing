const User = require("../models/User");
const File = require('../models/File'); // import your File model


// ------------------ GET USER PROFILE ------------------
exports.getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("-password");

        if (!user) return res.status(404).json({ message: "User not found" });

        res.json({ user });

    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// ------------------ UPDATE USER PROFILE ------------------
exports.updateProfile = async (req, res) => {
    try {
        const { username, email } = req.body;

        const updatedUser = await User.findByIdAndUpdate(
            req.user.id,
            { username, email },
            { new: true }
        ).select("-password");

        res.json({
            message: "Profile updated successfully",
            user: updatedUser
        });

    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// ------------------ ADMIN: GET ALL USERS ------------------
exports.getAllUsers = async (req, res) => {
    try {
        const users = await User.find().select("-password");
        res.json({ count: users.length, users });

    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// ------------------ ADMIN: DELETE USER ------------------
exports.deleteUser = async (req, res) => {
    try {
        const userId = req.params.id;

        await User.findByIdAndDelete(userId);

        res.json({ message: "User deleted successfully" });

    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// ------------------ ADMIN: UPDATE USER ROLE ------------------
exports.updateUserRole = async (req, res) => {
    try {
        const { role } = req.body;

        if (!["admin", "user"].includes(role)) {
            return res.status(400).json({ message: "Invalid role" });
        }

        const user = await User.findByIdAndUpdate(
            req.params.id,
            { role },
            { new: true }
        ).select("-password");

        res.json({
            message: "User role updated successfully",
            user
        });

    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};


// storage

exports.getUserStorage = async (req, res) => {
  try {
    console.log("req.user:", req.user);
    const userId = req.user._id; // from your auth middleware

    // Find all files uploaded by this user
    const userFiles = await File.find({ user: userId });

    const totalFiles = userFiles.length;

    // Calculate used storage in MB
    const usedStorageMB = userFiles.reduce((sum, file) => sum + (file.size / (1024 * 1024)), 0);

    const totalStorageMB = 256 * 1024; // 256 GB in MB

    res.json({
      totalFiles,
      usedStorageMB: parseFloat(usedStorageMB.toFixed(2)),
      totalStorageMB,
    });
  } catch (err) {
    console.error("Error in getUserStorage:", err);
    res.status(500).json({ error: "Failed to fetch storage info" });
  }
};
