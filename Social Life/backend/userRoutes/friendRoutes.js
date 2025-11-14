import express from "express";
import User from "../models/users.js";

const router = express.Router();

/**
 * @route POST /api/friends/add
 * @desc Send friend request
 */
router.post("/add", async (req, res) => {
    try {
        const { senderId, receiverId } = req.body;

        if (!senderId || !receiverId) {
            return res.json({ message: "Missing sender or receiver ID", status: 400 });
        }

        if (senderId === receiverId) {
            return res.json({ message: "You cannot add yourself as a friend", status: 400 });
        }

        const sender = await User.findById(senderId);
        const receiver = await User.findById(receiverId);

        if (!sender || !receiver) {
            return res.json({ message: "User not found", status: 404 });
        }

        // Check if already friends
        if (sender.friends.includes(receiverId)) {
            return res.json({ message: "Already friends", status: 400 });
        }

        // Check if request already sent
        const alreadyRequested = receiver.notifications.some(
            (n) => n.sender.toString() === senderId && n.type === "friend_request"
        );
        if (alreadyRequested) {
            return res.json({ message: "Request already sent", status: 400 });
        }

        // Add notification to receiver
        receiver.notifications.push({
            sender: senderId,
            message: `${sender.name} sent you a friend request`,
            type: "friend_request",
        });

        await receiver.save();

        return res.json({ message: "Friend request sent successfully!", status: 200 });
    } catch (error) {
        console.error(error);
        return res.json({ message: "Internal Server Error", status: 500 });
    }
});

/**
 * @route GET /api/friends/notifications/:userId
 * @desc Get all notifications for a user
 */
router.get("/notifications/:userId", async (req, res) => {
    try {
        const userId = req.params.userId;

        // ⚡ Populate sender details (name, email, image)
        const user = await User.findById(userId).populate({
            path: "notifications.sender",
            select: "name email image",
        });

        if (!user) {
            return res.json({ status: 404, message: "User not found" });
        }

        // ✅ Reverse order so latest notification comes first
        const notifications = (user.notifications || []).reverse();

        console.log(res);
        return res.json({
            status: 200,
            notifications,
        });
    } catch (error) {
        console.error("Error fetching notifications:", error);
        return res.json({
            status: 500,
            message: "Error fetching notifications",
        });
    }
});

/**
 * @route POST /api/friends/respond
 * @desc Accept or reject friend request
 */

router.post("/respond", async (req, res) => {
    try {
        const { senderId, receiverId, action } = req.body;

        if (!senderId || !receiverId || !action) {
            return res.json({ message: "Missing required fields", status: 400 });
        }

        const sender = await User.findById(senderId);
        const receiver = await User.findById(receiverId);

        if (!sender || !receiver) {
            return res.json({ message: "User not found", status: 404 });
        }

        if (action === "accept") {
            // ✅ Add each other as friends (check to prevent duplicates)
            if (!sender.friends.some((id) => id.toString() === receiverId)) {
                sender.friends.push(receiverId);
            }

            if (!receiver.friends.some((id) => id.toString() === senderId)) {
                receiver.friends.push(senderId);
            }

            // ✅ Remove friend request notification from receiver
            receiver.notifications = receiver.notifications.filter(
                (n) => n.sender.toString() !== senderId
            );

            await sender.save();
            await receiver.save();

            return res.json({ message: "Friend request accepted!", status: 200 });
        } else if (action === "reject") {
            receiver.notifications = receiver.notifications.filter(
                (n) => n.sender.toString() !== senderId
            );
            await receiver.save();
            return res.json({ message: "Friend request rejected!", status: 200 });
        } else {
            return res.json({ message: "Invalid action", status: 400 });
        }
    } catch (error) {
        console.error(error);
        return res.json({ message: "Internal Server Error", status: 500 });
    }
});

export default router;
