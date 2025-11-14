<template>
  <section class="content">
    <!-- Search Input -->
    <div class="search-container">
      <div>
        <h3>Welcome, <span class="username">{{ currentUser.name }}</span> 👋 </h3>
      </div>
      <div class="search-box">
        <i class="fas fa-search"></i>
        <input v-model="searchQuery" type="text" placeholder="Search users by name or email..." class="search-input"
          @input="filterUsers" />
      </div>
    </div>

    <!-- Users Table -->
    <table class="user-table">
      <thead>
        <tr>
          <th>Image</th>
          <th>Name</th>
          <th>Email</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(user, index) in filteredUsers" :key="user._id">
          <td>
            <img :src="user.image || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'" alt="user"
              class="user-img" />
          </td>
          <td><router-link :to="`/user/profile/${user._id}`"> {{ user.name }} </router-link></td>
          <td>{{ user.email }}</td>
          <td>
            <button v-if="user._id !== currentUserId && user.isFriend" class="btn btn-view" @click="unFriend(user)">
              Unfriend
            </button>

            <button v-if="user._id !== currentUserId && user.isFriend" class="btn btn-secondary"
              @click="openChat(user)">
              Chat
            </button>

            <button v-else-if="user._id !== currentUserId && !user.isFriend" class="btn btn-view"
              @click="addFriend(user)">
              Add Friend
            </button>
          </td>
        </tr>
        <tr v-if="filteredUsers.length === 0">
          <td colspan="4" class="no-results">
            No users found matching "{{ searchQuery }}"
          </td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

<script lang="ts" setup>
import { ref, onMounted } from "vue";
import axios from "axios";
import socket from "../socketToastr/socketClient.js";

// Define the emit function FIRST
const emit = defineEmits(['open-chat']);

interface User {
  _id: string;
  name: string;
  email: string;
  image?: string;
  isFriend?: boolean; // Add this if it exists in your data
}

const users = ref<User[]>([]);
const filteredUsers = ref<User[]>([]);
const currentUserId = ref<string | null>(null);
const searchQuery = ref<string>("");

// Move currentUser inside the script
const currentUser = ref(JSON.parse(localStorage.getItem("user") || "{}"));

// Open chat function
const openChat = (user: User) => {
  // console.log('Opening chat with:', user.name);
  emit('open-chat', user);
};

const fetchUsers = async () => {
  try {
    const res = await axios.get(`http://localhost:3000/api/auth/get-users/${currentUser.value.id}`);
    if (res.data.status === 200) {
      users.value = res.data.users;
      filteredUsers.value = res.data.users;

      // console.log(users);
    } else {
      console.warn("Failed:", res.data.message);
    }
  } catch (err) {
    console.error("Error fetching users:", err);
  }
};

const filterUsers = () => {
  if (!searchQuery.value.trim()) {
    filteredUsers.value = users.value;
    return;
  }

  const query = searchQuery.value.toLowerCase();
  filteredUsers.value = users.value.filter(user =>
    user.name.toLowerCase().includes(query) ||
    user.email.toLowerCase().includes(query)
  );
};

const addFriend = async (user: User) => {
  try {
    const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
    if (!currentUser.id) {
      alert("User not logged in");
      return;
    }

    socket.emit('send_friend_request', {
      senderId: currentUser.id,
      receiverId: user._id,
    });

    socket.on('friend_request_sent', (data) => {
      alert(data.message);
      socket.disconnect();
    });

    socket.on('notification_error', (error) => {
      alert(error.error);
      socket.disconnect();
    });

  } catch (err) {
    console.error("Error sending friend request:", err);
    alert("Something went wrong!");
  }
};

const unFriend = (user: User) => {
  const currentUser = JSON.parse(localStorage.getItem("user") || "{}");

  const confirmUnfriend = confirm(`Are you sure you want to unfriend ${user.name}?`);

  if (!confirmUnfriend) return;

  socket.emit("unfriend_user", {
    senderId: currentUser.id,
    receiverId: user._id,
  });
};

onMounted(() => {
  const storedUser = localStorage.getItem("user");
  if (storedUser) {
    const parsed = JSON.parse(storedUser);
    currentUserId.value = parsed.id || parsed._id;
  }
  fetchUsers();
});
</script>