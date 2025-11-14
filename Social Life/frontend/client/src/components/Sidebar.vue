<template>
  <aside class="sidebar">
    <h2 class="logo">Social Life</h2>
    <nav>
     <ul>
        <li>
          <router-link to="/dashboard" class="nav-link" active-class="active">🏠 Dashboard</router-link>
        </li>
        <li>
          <router-link to="/profile" class="nav-link" active-class="active">
            👤 Your Profile
          </router-link>
        </li>
      </ul>
    </nav>
  </aside>
</template>

<script setup lang="ts"></script>
