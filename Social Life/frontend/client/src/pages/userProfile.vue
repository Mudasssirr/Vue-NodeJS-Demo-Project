<template>
  <section class="content">
    <div class="dashboard">
      <Sidebar />
      <div class="main">
        <Header title="User Profile" />

        <div class="profile-view-container">
          <div v-if="loading" class="loading">Loading user profile...</div>

          <div v-else class="profile-card">
            <div class="profile-picture-section">
              <img
                :src="userData.image || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'"
                alt="Profile Picture"
                class="profile-picture"
              />
              <h2 class="username">{{ userData.name }}</h2>
              <p class="user-email">{{ userData.email }}</p>
            </div>

            <div class="profile-actions">
              <button
                v-if="!isFriend && !isSelf"
                class="btn btn-add"
                @click="addFriend"
              >
                Add Friend
              </button>

              <button
                v-if="isFriend && !isSelf"
                class="btn btn-unfriend"
                @click="unFriend"
              >
                Unfriend
              </button>

              <button
                v-if="isFriend && !isSelf"
                class="btn btn-chat"
                @click="openChat"
              >
                Chat
              </button>
            </div>
          </div>
        </div>

        <!-- ✅ Chat Widget Integration -->
        <ChatWidget
          v-if="selectedFriend"
          :friend="selectedFriend"
          :current-user="currentUser"
          @close="closeChat"
        />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import Sidebar from "@/components/Sidebar.vue";
import Header from "@/components/Header.vue";
import ChatWidget from "@/components/ChatWidget.vue";
import axios from "axios";
import socket from "../socketToastr/socketClient.js";
import { useRoute } from "vue-router";

const route = useRoute();
const userId = route.params.userId as string;

const userData = ref<any>({});
const loading = ref(true);
const isFriend = ref(false);
const isSelf = ref(false);
const selectedFriend = ref<any>(null);
const currentUser = JSON.parse(localStorage.getItem("user") || "{}");

onMounted(async () => {
  try {
    const res = await axios.get(`http://localhost:3000/api/auth/get-user/${userId}`);
    if (res.data.status === 200) {
      userData.value = res.data.user;
      isSelf.value = currentUser.id === res.data.user._id;
    }

    const friendRes = await axios.get(`http://localhost:3000/api/auth/get-users/${currentUser.id}`);
    const users = friendRes.data.users || [];
    const friend = users.find((u: any) => u._id === userId);
    isFriend.value = friend?.isFriend || false;

    socket.emit("join_chat", currentUser.id); // Join user’s room

    loading.value = false;
  } catch (err) {
    console.error("Error fetching profile:", err);
    loading.value = false;
  }
});

const addFriend = () => {
  socket.emit("send_friend_request", {
    senderId: currentUser.id,
    receiverId: userId,
  });
};

const unFriend = () => {
  if (confirm(`Are you sure you want to unfriend ${userData.value.name}?`)) {
    socket.emit("unfriend_user", {
      senderId: currentUser.id,
      receiverId: userId,
    });
  }
};

// ✅ Local chat open/close logic
const openChat = () => {
  selectedFriend.value = userData.value;
  socket.emit("join_chat", currentUser.id);
};

const closeChat = () => {
  selectedFriend.value = null;
};
</script>
