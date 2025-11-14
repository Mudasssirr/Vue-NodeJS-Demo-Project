<template>
    <div class="chat-widget-overlay" v-if="isOpen" @click="closeChat">
        <div class="chat-widget" @click.stop>
            <div class="chat-header">
                <div class="chat-user-info">
                    <img 
                        :src="friend.image || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'" 
                        alt="friend" 
                        class="friend-avatar"
                    />
                    <span>Chat with {{ friend.name }}</span>
                </div>
                <button class="close-btn" @click="closeChat">×</button>
            </div>

            <div class="chat-body" ref="chatBody">
                <div 
                    v-for="message in messages" 
                    :key="message._id"
                    :class="['message', message.sender._id === currentUser.id ? 'sender' : 'receiver']"
                >
                    <div class="message-content">{{ message.content }}</div>
                    <div class="message-time">{{ formatTime(message.timestamp) }}</div>
                </div>
                
                <div v-if="loading" class="loading">Loading messages...</div>
                <div v-if="messages.length === 0 && !loading" class="no-messages">
                    No messages yet. Start a conversation!
                </div>
            </div>

            <div class="chat-input">
                <input 
                    v-model="newMessage" 
                    type="text" 
                    placeholder="Type a message..." 
                    @keyup.enter="sendMessage"
                    :disabled="loading"
                />
                <button @click="sendMessage" :disabled="loading || !newMessage.trim()">
                    Send
                </button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from "vue";
import { io, Socket } from "socket.io-client";

interface User {
    _id: string;
    name: string;
    email: string;
    image?: string;
}

interface Message {
    _id: string;
    sender: User;
    content: string;
    timestamp: Date;
}

interface Props {
    friend: User;
    currentUser: any;
}

const props = defineProps<Props>();
const emit = defineEmits(['close']);

const isOpen = ref(true);
const messages = ref<Message[]>([]);
const newMessage = ref("");
const loading = ref(false);
const socket = ref<Socket | null>(null);
const chatBody = ref<HTMLElement | null>(null);

// Initialize socket connection
const initSocket = () => {
    socket.value = io('http://localhost:3000');
    
    // Join user's personal room
    socket.value.emit('join_chat', props.currentUser.id);
    
    // Listen for new messages
    socket.value.on('receive_message', (message: Message) => {
        // Only show messages between current user and selected friend
        if (message.sender._id === props.friend._id || message.sender._id === props.currentUser.id) {
            messages.value.push(message);
            scrollToBottom();
        }
    });
    
    // Listen for message history
    socket.value.on('message_history', (history: Message[]) => {
        messages.value = history;
        loading.value = false;
        scrollToBottom();
    });
    
    socket.value.on('message_error', (error) => {
        console.error('Message error:', error);
        loading.value = false;
        alert('Error: ' + error.error);
    });
};

// Load message history
const loadMessages = () => {
    if (socket.value) {
        loading.value = true;
        socket.value.emit('get_messages', {
            userId: props.currentUser.id,
            friendId: props.friend._id
        });
    }
};

// Send message
const sendMessage = async () => {
    if (!newMessage.value.trim() || !socket.value) return;

    const messageData = {
        senderId: props.currentUser.id,
        receiverId: props.friend._id,
        content: newMessage.value.trim()
    };

    socket.value.emit('send_message', messageData);
    newMessage.value = "";
};

// Utility functions
const formatTime = (timestamp: Date) => {
    return new Date(timestamp).toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
};

const scrollToBottom = () => {
    nextTick(() => {
        if (chatBody.value) {
            chatBody.value.scrollTop = chatBody.value.scrollHeight;
        }
    });
};

const closeChat = () => {
    if (socket.value) {
        socket.value.disconnect();
    }
    emit('close');
};

// Lifecycle
onMounted(() => {
    initSocket();
    loadMessages();
});

onUnmounted(() => {
    if (socket.value) {
        socket.value.disconnect();
    }
});
</script>

<style scoped>
.chat-widget-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: flex-end;
    align-items: flex-end;
    z-index: 1000;
}

.chat-widget {
    width: 350px;
    height: 500px;
    background: white;
    border-radius: 10px 10px 0 0;
    display: flex;
    flex-direction: column;
    box-shadow: 0 -5px 25px rgba(0, 0, 0, 0.2);
    margin: 20px;
}

.chat-header {
    background: #007bff;
    color: white;
    padding: 15px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-radius: 10px 10px 0 0;
}

.chat-user-info {
    display: flex;
    align-items: center;
    gap: 10px;
}

.friend-avatar {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    object-fit: cover;
}

.close-btn {
    background: none;
    border: none;
    color: white;
    font-size: 20px;
    cursor: pointer;
    padding: 0;
    width: 30px;
    height: 30px;
    display: flex;
    align-items: center;
    justify-content: center;
}

.chat-body {
    flex: 1;
    padding: 15px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.message {
    max-width: 80%;
    padding: 10px;
    border-radius: 15px;
    position: relative;
}

.message.sender {
    align-self: flex-end;
    background: #007bff;
    color: white;
    border-bottom-right-radius: 5px;
}

.message.receiver {
    align-self: flex-start;
    background: #f1f1f1;
    color: #333;
    border-bottom-left-radius: 5px;
}

.message-content {
    margin-bottom: 5px;
    word-wrap: break-word;
}

.message-time {
    font-size: 0.7em;
    opacity: 0.7;
    text-align: right;
}

.chat-input {
    padding: 15px;
    border-top: 1px solid #ddd;
    display: flex;
    gap: 10px;
}

.chat-input input {
    flex: 1;
    padding: 10px;
    border: 1px solid #ddd;
    border-radius: 20px;
    outline: none;
}

.chat-input button {
    background: #007bff;
    color: white;
    border: none;
    padding: 10px 20px;
    border-radius: 20px;
    cursor: pointer;
}

.chat-input button:disabled {
    background: #ccc;
    cursor: not-allowed;
}

.loading, .no-messages {
    text-align: center;
    color: #666;
    padding: 20px;
}
</style>