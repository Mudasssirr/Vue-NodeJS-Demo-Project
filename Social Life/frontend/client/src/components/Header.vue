<template>
  <header class="header">
    <h2>{{ title }}</h2>

    <div class="header-actions">
      <!-- 🔔 Notification Bell -->
      <div class="notification-wrapper" @click="toggleDropdown">
        <span class="bell-icon">🔔</span>
        <!-- Notification badge -->
        <span v-if="notifications.length > 0" class="notification-badge">
          {{ notifications.length }}
        </span>

        <!-- ✅ Dropdown -->
        <div v-if="showDropdown" class="dropdown">
          <p v-if="notifications.length === 0" class="empty">No new notifications</p>
          <ul v-else>
            <li v-for="(n, i) in notifications" :key="i" class="notification-item">
              <div class="notification-text">
                <strong>{{ n.sender?.name || "Someone" }}</strong> {{ n.message }}
                <span class="notification-time">{{ formatTime(n.createdAt) }}</span>
              </div>

              <div v-if="n.type === 'friend_request'" class="notification-actions">
                <button class="btn btn-accept" @click="respondRequest(n.sender._id, 'accept')">Accept</button>
                <button class="btn btn-reject" @click="respondRequest(n.sender._id, 'reject')">Reject</button>
              </div>
            </li>
          </ul>
        </div>
      </div>

      <!-- 🚪 Logout Button -->
      <button class="logout-btn" @click="logout">Logout</button>
    </div>
  </header>
</template>

<script lang="ts" setup>
import { defineProps, ref, onMounted, onBeforeUnmount } from "vue";
import axios from "axios";
import { io, Socket } from "socket.io-client";

const props = defineProps<{ title: string }>();

const showDropdown = ref(false);
const notifications = ref<any[]>([]);
const socket = ref<Socket | null>(null);
const currentUser = ref<any>(null);

const initSocket = () => {
  socket.value = io('http://localhost:3000');
  
  // Join notifications room
  socket.value.emit('join_notifications', currentUser.value.id);
  
  // Listen for new notifications
  socket.value.on('new_notification', (notification: any) => {
    // console.log('📩 New notification received:', notification);
    notifications.value.unshift(notification); // Add to beginning
  });
  
  // Listen for friend request responses
  socket.value.on('friend_request_accepted', (data: any) => {
    alert(data.message);
    // Refresh notifications to remove the accepted request
    fetchNotifications();
  });
  
  socket.value.on('friend_request_rejected', (data: any) => {
    alert(data.message);
  });
  
  socket.value.on('notification_error', (error: any) => {
    console.error('Notification error:', error);
    alert('Error: ' + error.error);
  });
};

const toggleDropdown = () => {
  showDropdown.value = !showDropdown.value;
};

// Fetch Notifications from Backend
const fetchNotifications = async () => {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    if (!user?.id) return;

    const res = await axios.get(
      `http://localhost:3000/api/friends/notifications/${user.id}`
    );

    if (res.data.status === 200) {
      notifications.value = res.data.notifications;
    } else {
      console.warn("Failed to fetch notifications:", res.data.message);
    }
  } catch (err) {
    console.error("Error fetching notifications:", err);
  }
};

// Hide dropdown when clicking outside
const handleClickOutside = (event: MouseEvent) => {
  const dropdown = document.querySelector(".notification-wrapper");
  if (dropdown && !dropdown.contains(event.target as Node)) {
    showDropdown.value = false;
  }
};

const respondRequest = async (senderId: string, action: "accept" | "reject") => {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "{}");

    // Use Socket.io for real-time response
    if (socket.value) {
      socket.value.emit('respond_friend_request', {
        senderId,
        receiverId: user.id,
        action,
      });
    } else {
      // Fallback to HTTP if socket not available
      const res = await axios.post("http://localhost:3000/api/friends/respond", {
        senderId,
        receiverId: user.id,
        action,
      });

      if (res.data.status === 200) {
        alert(res.data.message);
        fetchNotifications();
      } else {
        alert(res.data.message || "Failed to respond");
      }
    }

    // Remove the notification from local state immediately
    notifications.value = notifications.value.filter(
      n => !(n.sender?._id === senderId && n.type === 'friend_request')
    );

  } catch (err) {
    console.error("Error responding to request:", err);
    alert("Something went wrong!");
  }
};

const formatTime = (timestamp: string) => {
  return new Date(timestamp).toLocaleTimeString([], { 
    hour: '2-digit', 
    minute: '2-digit' 
  });
};

onMounted(() => {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  currentUser.value = user;
  
  if (user.id) {
    initSocket();
    fetchNotifications();
  }
  
  document.addEventListener("click", handleClickOutside);
});

onBeforeUnmount(() => {
  if (socket.value) {
    socket.value.disconnect();
  }
  document.removeEventListener("click", handleClickOutside);
});

const logout = () => {
  if (socket.value) {
    socket.value.disconnect();
  }
  localStorage.clear();
  window.location.href = "/";
};
</script>

<style scoped>
.notification-badge {
  position: absolute;
  top: -8px;
  right: -8px;
  background: #ff4444;
  color: white;
  border-radius: 50%;
  width: 18px;
  height: 18px;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.notification-time {
  display: block;
  font-size: 0.8em;
  color: #666;
  margin-top: 4px;
}

/* Rest of your existing styles */
</style>