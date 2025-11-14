<template>
  <div class="center-box">
    <h2>Register</h2>

    <div class="p-fluid">
      <label>Name</label>
      <input v-model="name" class="p-inputtext p-component" />

      <label>Email</label>
      <input v-model="email" type="email" class="p-inputtext p-component" />

      <label>Password</label>
      <input v-model="password" type="password" class="p-inputtext p-component" />

      <button class="p-button p-component" @click="registerUser">Register</button>
    </div>

    <p>Already registered? <router-link to="/">Login</router-link></p>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref } from "vue";
import axios from "axios";

export default defineComponent({
  setup() {
    const name = ref<string>("");
    const email = ref<string>("");
    const password = ref<string>("");

    const registerUser = async () => {
      try {
        const res = await axios.post("http://localhost:3000/api/auth/register", {
          name: name.value,
          email: email.value,
          password: password.value,
        });

        alert(res.data.message);
        if (res.data.status === 200) window.location.href = "/";
      } catch {
        alert("Registration failed");
      }
    };

    return { name, email, password, registerUser };
  },
});
</script>

<style>
.center-box {
  width: 350px;
  margin: 80px auto;
}
</style>
