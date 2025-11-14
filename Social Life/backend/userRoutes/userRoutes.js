import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/users.js";
import dotenv from "dotenv";

dotenv.config();

const jwt_secret = process.env.JWT_SECRET;
const passwordLength = 10;
const router = express.Router();

router.post("/register", async (req, res) => {
    try {
        const { email, password, name, image } = req.body;

        if (!email || !password || !name) {
            return res.json({
                message: "Required Fields Are Missing",
                status: 400,
            });
        }

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.json({
                message: "User Already Registered, Please Login",
                status: 400,
            });
        }

        const hashedPassword = await bcrypt.hash(password, passwordLength);

        const newUser = new User({
            email,
            password: hashedPassword,
            name,
            image: image || "",
        });

        await newUser.save();

        return res.json({ message: "User Registered Successfully", status: 200 });

    } catch (error) {
        return res.json({ message: "Internal Server Error", status: 500 });
    }
});

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.json({
                message: "Email and Password is required",
                status: 400,
            });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.json({
                message: "User not found, please register",
                status: 401,
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.json({ message: "Invalid credentials", status: 401 });
        }

        const payload = {
            name: user.name,
            id: user._id,
            email: user.email,
            image: user.image,
        };

        const token = jwt.sign(payload, jwt_secret, { expiresIn: "12h" });

        return res.json({
            message: "Login Successful",
            status: 200,
            token: token,
            user: payload,
        });
    } catch (error) {
        console.log(error)
        return res.json({ message: "Internal Server Error", status: 500 });
    }
});

/**
 * @route GET /api/auth/get-users/:id
 * @desc Get all user by ID (except current user) for dashboard page
 */

router.get("/get-users/:id", async (req, res) => {
  try {
    const userId = req.params.id;

    // 🧩 Find the current user to get his friends array
    const currentUser = await User.findById(userId).select("friends");

    if (!currentUser) {
      return res.json({ status: 404, message: "Current user not found" });
    }

    // 🧠 Get all users except the current one
    const users = await User.find({ _id: { $ne: userId } }).select("-password");

    // ✅ Map users and add isFriend = true/false
    const usersWithFriendStatus = users.map((u) => ({
      ...u.toObject(),
      isFriend: currentUser.friends.some(
        (friendId) => friendId.toString() === u._id.toString()
      ),
    }));

    return res.json({
      status: 200,
      message: "Users fetched successfully",
      users: usersWithFriendStatus,
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    return res.json({
      status: 500,
      message: "Internal Server Error",
    });
  }
});

/**
 * @route GET /api/auth/get-user/:id
 * @desc Get a single user by ID (for profile page)
 */
router.get("/get-user/:id", async (req, res) => {
  try {
    const { id } = req.params;

    // Find the user and exclude password field
    const user = await User.findById(id).select("-password");

    if (!user) {
      return res.json({
        status: 404,
        message: "User not found",
      });
    }

    return res.json({
      status: 200,
      message: "User fetched successfully",
      user,
    });
  } catch (error) {
    console.error("Error fetching user:", error);
    return res.json({
      status: 500,
      message: "Internal Server Error",
    });
  }
});


export default router;