import { createApp } from 'vue'
import { createPinia } from 'pinia'
import 'vue3-toastify/dist/index.css'
import Vue3Toastify, { toast } from 'vue3-toastify'

import App from './App.vue';
import './assets/styles.css';
import './assets/updateProfile.css';
import router from './router';


const app = createApp(App)

app.use(Vue3Toastify, {
  autoClose: 3000,
  position: 'top-right',
  theme: 'colored'
})

app.use(createPinia())
app.use(router)

app.mount('#app')
