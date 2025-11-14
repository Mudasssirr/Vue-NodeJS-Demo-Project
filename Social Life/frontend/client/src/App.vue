<script setup lang="ts">
import socket from "./socketToastr/socketClient.js";

  const currentUser = JSON.parse(localStorage.getItem("user") || "{}");

  // 👇 Join socket rooms once the app starts
  if (currentUser?.id) {
    socket.emit("join_notifications", currentUser.id);
    socket.emit("join_chat", currentUser.id);
  }
</script>

<template>
  <div>
    <main>
      <router-view />
    </main>
  </div>
</template>

<style scoped>
/* Optional global styling */
</style>
