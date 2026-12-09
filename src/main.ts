import { createApp } from 'vue'
import ArcoVue from '@arco-design/web-vue'
import '@arco-design/web-vue/dist/arco.css'
import App from './App.vue'
import router from './router'
import './styles/main.scss'
// 背景色模块加载时即按背景明暗设置 Arco 主题，避免首屏闪一下深色
import './composables/useAppBackground'

createApp(App).use(ArcoVue).use(router).mount('#app')
