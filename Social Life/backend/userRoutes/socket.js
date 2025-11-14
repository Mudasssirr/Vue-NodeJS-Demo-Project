import Message from "../models/messages.js";
import User from "../models/users.js";

export default function socketHandler(io) {
    io.on('connection', (socket) => {
        console.log('✅ User connected:', socket.id);

        // --- Notification sockets ---
        socket.on('join_notifications', (userId) => {
            socket.join(`notifications_${userId}`);
            console.log(`✅ User ${userId} joined notifications room`);
        });

        socket.on('send_friend_request', async (data) => {
            try {
                const { senderId, receiverId } = data;
                const sender = await User.findById(senderId);
                const receiver = await User.findById(receiverId);

                if (!sender || !receiver) {
                    socket.emit('notification_error', { error: 'User not found' });
                    return;
                }

                if (sender.friends.includes(receiverId)) {
                    socket.emit('notification_error', { error: 'Already friends' });
                    return;
                }

                const alreadyRequested = receiver.notifications.some(
                    (n) => n.sender.toString() === senderId && n.type === "friend_request"
                );

                if (alreadyRequested) {
                    socket.emit('notification_error', { error: 'Request already sent' });
                    return;
                }

                const notification = {
                    sender: senderId,
                    message: `${sender.name} sent you a friend request`,
                    type: "friend_request",
                    createdAt: new Date()
                };

                receiver.notifications.push(notification);
                await receiver.save();

                await receiver.populate({
                    path: 'notifications.sender',
                    select: 'name email image'
                });

                const newNotification = receiver.notifications[receiver.notifications.length - 1];
                io.to(`notifications_${receiverId}`).emit('new_notification', newNotification);

                socket.emit('friend_request_sent', { message: 'Friend request sent successfully!' });
            } catch (error) {
                console.error('Error sending friend request:', error);
                socket.emit('notification_error', { error: 'Failed to send friend request' });
            }
        });

        socket.on("unfriend_user", async (data) => {
            try {
                const { senderId, receiverId } = data;

                const sender = await User.findById(senderId);
                const receiver = await User.findById(receiverId);

                if (!sender || !receiver) {
                    socket.emit("notification_error", { error: "User not found" });
                    return;
                }

                // Remove each other from friends lists
                sender.friends = sender.friends.filter(id => id.toString() !== receiverId);
                receiver.friends = receiver.friends.filter(id => id.toString() !== senderId);

                await sender.save();
                await receiver.save();

                // Notify both users in real-time
                io.to(`notifications_${senderId}`).emit("friend_removed", {
                    message: `You unfriended ${receiver.name}`,
                    friendId: receiverId
                });

                io.to(`notifications_${receiverId}`).emit("friend_removed", {
                    message: `${sender.name} unfriended you`,
                    friendId: senderId
                });

                console.log(`❌ ${sender.name} and ${receiver.name} are no longer friends`);
            } catch (error) {
                console.error("Error unfriending user:", error);
                socket.emit("notification_error", { error: "Failed to unfriend user" });
            }
        });


        socket.on('respond_friend_request', async (data) => {
            try {
                const { senderId, receiverId, action } = data;
                const sender = await User.findById(senderId);
                const receiver = await User.findById(receiverId);

                if (!sender || !receiver) {
                    socket.emit('notification_error', { error: 'User not found' });
                    return;
                }

                if (action === 'accept') {
                    if (!sender.friends.includes(receiverId)) sender.friends.push(receiverId);
                    if (!receiver.friends.includes(senderId)) receiver.friends.push(senderId);

                    receiver.notifications = receiver.notifications.filter(
                        (n) => n.sender.toString() !== senderId
                    );

                    await sender.save();
                    await receiver.save();

                    io.to(`notifications_${senderId}`).emit('friend_request_accepted', {
                        message: `${receiver.name} accepted your friend request!`,
                        friendId: receiverId
                    });

                    io.to(`notifications_${receiverId}`).emit('friend_request_accepted', {
                        message: `You are now friends with ${sender.name}!`,
                        friendId: senderId
                    });

                } else if (action === 'reject') {
                    receiver.notifications = receiver.notifications.filter(
                        (n) => n.sender.toString() !== senderId
                    );
                    await receiver.save();

                    io.to(`notifications_${senderId}`).emit('friend_request_rejected', {
                        message: `${receiver.name} declined your friend request`
                    });
                }
            } catch (error) {
                console.error('Error responding to friend request:', error);
                socket.emit('notification_error', { error: 'Failed to process response' });
            }
        });

        // --- Chat sockets ---
        socket.on('join_chat', (userId) => {
            socket.join(userId);
            console.log(`✅ User ${userId} joined chat`);
        });

        socket.on('send_message', async (data) => {
            try {
                const { senderId, receiverId, content } = data;
                const message = new Message({ sender: senderId, receiver: receiverId, content });
                await message.save();
                await message.populate('sender', 'name image');

                io.to(senderId).emit('receive_message', message);
                io.to(receiverId).emit('receive_message', message);
            } catch (error) {
                console.error('Error sending message:', error);
                socket.emit('message_error', { error: 'Failed to send message' });
            }
        });

        socket.on('get_messages', async ({ userId, friendId }) => {
            try {
                const messages = await Message.find({
                    $or: [
                        { sender: userId, receiver: friendId },
                        { sender: friendId, receiver: userId }
                    ]
                })
                    .populate('sender', 'name image')
                    .sort({ timestamp: 1 });

                socket.emit('message_history', messages);
            } catch (error) {
                console.error('Error fetching messages:', error);
                socket.emit('message_error', { error: 'Failed to load messages' });
            }
        });

        socket.on('disconnect', () => {
            console.log('User disconnected:', socket.id);
        });
    });
}
