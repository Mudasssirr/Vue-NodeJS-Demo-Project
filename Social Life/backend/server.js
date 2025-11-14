import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { createServer } from "http"; // ← IMPORTANT: from 'http' module
import { Server } from "socket.io"; // ← IMPORTANT: from 'socket.io'
import authRoutes from "./userRoutes/userRoutes.js";
import friendRoutes from "./userRoutes/friendRoutes.js";
import profileRoutes from './userRoutes/profileRoutes.js';
import socketHandler from "./userRoutes/socket.js";
import Message from "./models/messages.js";
import User from './models/users.js'

dotenv.config();

const app = express();
// ↓↓↓ CRITICAL: Create HTTP server, not use Express directly
const server = createServer(app);


// ↓↓↓ Socket.io attached to HTTP server
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.log("❌ MongoDB Connection Failed:", err));

app.get("/", (req, res) => {
  res.json({ message: "Backend running successfully ✅" });
});

// Your existing routes
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/friends", friendRoutes);

// socket function
socketHandler(io);

const PORT = process.env.PORT || 3000;

// ↓↓↓ CRITICAL: Use server.listen NOT app.listen
server.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`✅ Socket.io is ready`);
});