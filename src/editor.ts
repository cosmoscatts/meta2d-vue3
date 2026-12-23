import ArcoVue from '@arco-design/web-vue'
import { createApp } from 'vue'

import App from './App.vue'

import '@arco-design/web-vue/dist/arco.css'
import './styles/arco.css'

createApp(App)
  .use(ArcoVue)
  .mount('#app')
