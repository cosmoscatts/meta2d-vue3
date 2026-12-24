import { createApp } from 'vue'

import 'virtual:uno.css'
import './styles/main.css'

const params = new URLSearchParams(location.search)
if (params.get('example') === 'editor') {
  import('../examples/EditorHost.vue').then(({ default: EditorHost }) => createApp(EditorHost).mount('#app'))
} else if (params.has('example')) {
  import('../examples/Embedded.vue').then(({ default: Embedded }) => createApp(Embedded).mount('#app'))
} else if (params.has('demo') || params.has('templates')) {
  import('./views/showcase/index.vue').then(({ default: Showcase }) => createApp(Showcase).mount('#app'))
} else {
  import('./editor')
}
