import { createRouter, createWebHistory } from "vue-router";

import SignupView from '../pages/Register.vue';
import LoginView from "../pages/Login.vue";
import DashboardView from "../pages/Dashboard.vue";
import UpdateProfile from "@/pages/UpdateProfile.vue";
import userProfile from "@/pages/userProfile.vue";

const routes = [
  { path: "/register", component: SignupView, meta: { guestOnly: true } },
  { path: "/", component: LoginView, meta: { guestOnly: true } },
  { path: "/login", component: LoginView, meta: { guestOnly: true } },
  { path: "/dashboard", component: DashboardView, meta: { requiresAuth: true } },
  { path: "/profile", component: UpdateProfile, meta: { requiresAuth: true } },
  {  path: "/user/profile/:userId",  component: userProfile, meta: { requiresAuth: true } },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// ✅ Middleware: Authentication Check
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem("token");

  if (to.meta.requiresAuth && !token) {
    next("/");
  }
  else if (to.meta.guestOnly && token) {
    next("/dashboard");
  }
  else {
    next();
  }
});

export default router