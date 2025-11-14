import express from "express";
import User from "../models/users.js";
import multer from "multer";
import path from "path";
import fs from "fs";

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = './uploads/profile-images';
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'profile-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

/**
 * @route GET /api/auth/user/:userId
 * @desc Get user data for profile editing
 */
router.get("/user/:userId", async (req, res) => {
  try {
    const userId = req.params.userId;

    const user = await User.findById(userId).select('-password');

    if (!user) {
      return res.json({ status: 404, message: "User not found" });
    }

    res.json({
      status: 200,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        image: user.image
      }
    });
  } catch (error) {
    console.error("Error fetching user data:", error);
    res.status(500).json({ status: 500, message: "Internal server error" });
  }
});

/**
 * @route POST /api/auth/upload-image
 * @desc Upload profile image
 */
router.post("/upload-image", upload.single('image'), async (req, res) => {
  const serverDomain = `${req.protocol}://${req.get('host')}`;
  try {
    if (!req.file) {
      return res.json({ status: 400, message: "No image file provided" });
    }
    // Construct the image URL (adjust based on your server setup)
    const imageUrl = `${serverDomain}/${req.file.path}`;
    console.log('req.file', imageUrl)

    res.json({
      status: 200,
      message: "Image uploaded successfully",
      imageUrl: imageUrl
    });
  } catch (error) {
    console.error("Error uploading image:", error);
    res.status(500).json({ status: 500, message: "Failed to upload image" });
  }
});

/**
 * @route PUT /api/auth/user/:userId
 * @desc Update user profile
 */
router.put("/user/:userId", async (req, res) => {
  try {
    const userId = req.params.userId;
    const { name, email, image } = req.body;

    // Check if email is already taken by another user
    if (email) {
      const existingUser = await User.findOne({ email, _id: { $ne: userId } });
      if (existingUser) {
        return res.json({ status: 400, message: "Email is already taken" });
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        name,
        email,
        ...(image && { image }) // Only update image if provided
      },
      { new: true, runValidators: true }
    ).select('-password');

    if (!updatedUser) {
      return res.json({ status: 404, message: "User not found" });
    }

    res.json({
      status: 200,
      message: "Profile updated successfully",
      user: updatedUser
    });
  } catch (error) {
    console.error("Error updating profile:", error);

    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.json({ status: 400, message: errors.join(', ') });
    }

    res.status(500).json({ status: 500, message: "Internal server error" });
  }
});

export default router;