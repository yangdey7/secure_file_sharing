const express = require("express");
const router = express.Router();

const {
    getProfile,
    updateProfile,
    getAllUsers,
    deleteUser,
    updateUserRole,
    getUserStorage
} = require("../controllers/userController");

const { protect, adminOnly } = require("../middleware/authMiddleware");

// USER ONLY ROUTES
router.get("/profile", protect, getProfile);
router.put("/profile", protect, updateProfile);

// ADMIN ONLY ROUTES
router.get("/", protect, adminOnly, getAllUsers);
router.delete("/:id", protect, adminOnly, deleteUser);
router.put("/:id/role", protect, adminOnly, updateUserRole);
router.get('/storage', protect, getUserStorage);

module.exports = router;
