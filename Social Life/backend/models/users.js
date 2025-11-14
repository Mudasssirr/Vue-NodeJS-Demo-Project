import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        password: { type: String, required: true },

        image: { type: String, default: "" },

        friends: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
            }
        ],
        notifications: [
            {
                sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
                message: { type: String },
                type: { type: String, enum: ["friend_request", "info"], default: "friend_request" },
                read: { type: Boolean, default: false },
                createdAt: { type: Date, default: Date.now }
            }
        ]
    },
    { timestamps: true }
)

export default mongoose.model("User", userSchema);