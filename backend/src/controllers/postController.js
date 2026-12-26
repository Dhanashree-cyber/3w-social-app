
const Post = require("../models/Post");
const cloudinary = require("../config/cloudinary");
const { Readable } = require("stream");

// Upload image to Cloudinary
const uploadImage = (buffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "3w-social-app",
        resource_type: "image",
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );

    Readable.from(buffer).pipe(stream);
  });
};

// CREATE POST
exports.createPost = async (req, res) => {
  try {
    const { text } = req.body;

    if (
      (!text || !text.trim()) &&
      !req.file
    ) {
      return res.status(400).json({
        success: false,
        message: "Add text or an image to create a post",
      });
    }

    let imageUrl = "";

    if (req.file) {
      imageUrl = await uploadImage(req.file.buffer);
    }

    const post = await Post.create({
      authorId: req.user._id,
      username: req.user.username,
      text: text?.trim() || "",
      imageUrl,
    });

    res.status(201).json({
      success: true,
      message: "Post created successfully",
      post,
    });
  } catch (error) {
    console.error("Create post error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to create post",
    });
  }
};

// PUBLIC FEED
exports.getPosts = async (req, res) => {
  try {
    const posts = await Post.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.status(200).json({
      success: true,
      count: posts.length,
      posts,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve posts",
    });
  }
};

// LIKE / UNLIKE
exports.toggleLike = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    const existingLike = post.likes.find(
      (like) => like.userId.toString() === req.user._id.toString()
    );

    if (existingLike) {
      post.likes = post.likes.filter(
        (like) => like.userId.toString() !== req.user._id.toString()
      );
    } else {
      post.likes.push({
        userId: req.user._id,
        username: req.user.username,
      });
    }

    await post.save();

    res.status(200).json({
      success: true,
      message: existingLike ? "Like removed" : "Post liked",
      likesCount: post.likes.length,
      liked: !existingLike,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Like operation failed",
    });
  }
};

// ADD COMMENT
exports.addComment = async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: "Comment cannot be empty",
      });
    }

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    post.comments.push({
      userId: req.user._id,
      username: req.user.username,
      text: text.trim(),
    });

    await post.save();

    res.status(201).json({
      success: true,
      message: "Comment added successfully",
      commentsCount: post.comments.length,
      comments: post.comments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to add comment",
    });
  }
};
