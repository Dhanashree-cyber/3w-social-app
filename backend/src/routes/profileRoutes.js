
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const {
  getMyProfile,
  getPublicProfile,
  updateMyProfile,
} = require("../controllers/profileController");

// Logged-in user's profile
router.get("/me", protect, getMyProfile);

// Update logged-in user's profile
router.put(
  "/me",
  protect,
  upload.single("profileImage"),
  updateMyProfile
);

// Public profile - any visitor can view
router.get("/:userId", getPublicProfile);

module.exports = router;
