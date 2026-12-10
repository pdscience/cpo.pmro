import { createApp } from 'vue'
import { createPinia } from 'pinia'

import './assets/main.css'
import App from './App.vue'
import router from './router'
import { useThemeStore } from '@/stores/theme'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)

useThemeStore().init()

app.use(router)

app.mount('#app')
// Force deploy qui. 10 dez 2026 11:20:47 -04
