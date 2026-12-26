
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const {
  createPost,
  getPosts,
  toggleLike,
  addComment,
} = require("../controllers/postController");

// Get public feed
router.get("/", getPosts);

// Create a post
router.post("/", protect, upload.single("image"), createPost);

// Like or unlike a post
router.post("/:id/like", protect, toggleLike);

// Add a comment
router.post("/:id/comments", protect, addComment);

module.exports = router;
