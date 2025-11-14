<template>
  <div class="dashboard">
    <Sidebar />

    <div class="main">
      <Header title="All Users" />
      <UserTable @open-chat="openChat" />
    </div>

    <ChatWidget 
      v-if="selectedFriend"
      :friend="selectedFriend"
      :current-user="currentUser"
      @close="closeChat"
    />
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted } from "vue";
import Sidebar from "../components/Sidebar.vue";
import Header from "../components/Header.vue";
import UserTable from "../components/UserTable.vue";
import ChatWidget from "../components/ChatWidget.vue";

interface User {
  _id: string;
  name: string;
  email: string;
  image?: string;
}

const selectedFriend = ref<User | null>(null);
const currentUser = ref<any>(null);

onMounted(() => {
  const token = localStorage.getItem("token");
  if (!token) window.location.href = "/";
  
  const user = localStorage.getItem("user");
  if (user) {
    currentUser.value = JSON.parse(user);
  }
});

const openChat = (user: User) => {
  selectedFriend.value = user;
};

const closeChat = () => {
  selectedFriend.value = null;
};
</script>