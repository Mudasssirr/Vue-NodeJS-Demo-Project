<template>
  <div class="center-box">
    <h2>Login</h2>

    <div class="p-fluid">
      <div class="p-field">
        <label>Email</label>
        <input v-model="email" type="email" class="p-inputtext" />
      </div>

      <div class="p-field">
        <label>Password</label>
        <input v-model="password" type="password" class="p-inputtext" />
      </div>

      <button class="p-button" @click="loginUser">Login</button>
    </div>

    <p>Not registered? <router-link to="/register">Create one</router-link></p>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref } from "vue";
import axios from "axios";
import { useRouter } from "vue-router";
import "../assets/login.css";

export default defineComponent({
  setup() {
    const router = useRouter();
    const email = ref<string>("");
    const password = ref<string>("");

    const loginUser = async () => {
      try {
        const res = await axios.post("http://localhost:3000/api/auth/login", {
          email: email.value,
          password: password.value,
        });

        if (res.data.status === 200) {
          localStorage.setItem("token", res.data.token);
          localStorage.setItem("user", JSON.stringify(res.data.user));
          
          router.push('/dashboard');
        } else {
          alert(res.data.message);
        }
      } catch (error) {
        alert("Login failed");
        console.log(error);
      }
    };

    return { email, password, loginUser };
  },
});
</script>
