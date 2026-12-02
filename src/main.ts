import { createApp } from 'vue'
import ArcoVue from '@arco-design/web-vue'
import '@arco-design/web-vue/dist/arco.css'
import App from './App.vue'
import router from './router'
import './styles/main.scss'

// 全局启用 Arco 暗色主题，与工业风大屏视觉统一
document.body.setAttribute('arco-theme', 'dark')

createApp(App).use(ArcoVue).use(router).mount('#app')
