// frontend/src/socketClient.js
import { io } from "socket.io-client";
import { toast } from "vue3-toastify";

const socket = io("http://localhost:3000");

socket.on("connect", () => {
    console.log("✅ Connected to socket:", socket.id);
});

// FRIEND REQUESTS
socket.on("new_notification", (notification) => {
    if (notification.type === "friend_request") {
        toast.info(`${notification.sender.name} sent you a friend request!`);
    }
});

socket.on("friend_request_sent", (data) => {
    toast.success(data.message);
});

socket.on("friend_removed", (data) => {
    toast.warning(data.message);
});

socket.on("friend_request_accepted", (data) => {
    toast.success(data.message);
});

socket.on("friend_request_rejected", (data) => {
    toast.warning(data.message);
});

// 💬 CHAT MESSAGES
socket.on("receive_message", (message) => {
    const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
    if (message.sender._id !== currentUser.id) {
        toast.info(`💬 New message from ${message.sender.name}`);
    }
});

// ❌ ERRORS
socket.on("notification_error", (data) => toast.error(data.error));
socket.on("message_error", (data) => toast.error(data.error));

export default socket;
