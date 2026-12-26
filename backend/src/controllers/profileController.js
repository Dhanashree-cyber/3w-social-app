
const mongoose = require("mongoose");
const User = require("../models/User");
const Post = require("../models/Post");
const cloudinary = require("../config/cloudinary");
const { Readable } = require("stream");

// Upload profile image to Cloudinary
const uploadProfileImage = (buffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "3w-social-app/profiles",
        resource_type: "image",
        transformation: [
          { width: 500, height: 500, crop: "fill", gravity: "face" },
        ],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );

    Readable.from(buffer).pipe(stream);
  });
};

// GET MY PROFILE
exports.getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const posts = await Post.find({
      authorId: user._id,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      user,
      posts,
    });
  } catch (error) {
    console.error("Get profile error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load profile",
    });
  }
};

// GET ANOTHER USER'S PUBLIC PROFILE
exports.getPublicProfile = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const user = await User.findById(userId).select(
      "username displayName bio profileImage createdAt"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const posts = await Post.find({
      authorId: user._id,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      user,
      posts,
    });
  } catch (error) {
    console.error("Get public profile error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load this user's profile",
    });
  }
};

// UPDATE MY PROFILE
exports.updateMyProfile = async (req, res) => {
  try {
    const { username, displayName, bio } = req.body;

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const previousUsername = user.username;

    if (username !== undefined) {
      if (typeof username !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid username",
        });
      }

      const cleanUsername = username.trim();

      if (!/^[a-zA-Z0-9_]{3,30}$/.test(cleanUsername)) {
        return res.status(400).json({
          success: false,
          message:
            "Username must be 3-30 characters and contain only letters, numbers and underscores",
        });
      }

      const existingUser = await User.findOne({
        username: cleanUsername,
        _id: { $ne: user._id },
      });

      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "Username is already taken",
        });
      }

      user.username = cleanUsername;
    }

    if (displayName !== undefined) {
      if (typeof displayName !== "string" || displayName.trim().length > 50) {
        return res.status(400).json({
          success: false,
          message: "Display name cannot exceed 50 characters",
        });
      }

      user.displayName = displayName.trim();
    }

    if (bio !== undefined) {
      if (typeof bio !== "string" || bio.trim().length > 160) {
        return res.status(400).json({
          success: false,
          message: "Bio cannot exceed 160 characters",
        });
      }

      user.bio = bio.trim();
    }

    if (req.file) {
      user.profileImage = await uploadProfileImage(req.file.buffer);
    }

    user.profileCompleted = Boolean(
      user.displayName || user.bio || user.profileImage
    );

    await user.save();

    // Keep the username on the user's existing posts in sync
    if (previousUsername !== user.username) {
      await Post.updateMany(
        { authorId: user._id },
        { $set: { username: user.username } }
      );
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
        bio: user.bio,
        profileImage: user.profileImage,
        profileCompleted: user.profileCompleted,
      },
    });
  } catch (error) {
    console.error("Update profile error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update profile",
    });
  }
};
