<script setup lang="ts">
import { onBeforeUnmount, ref, useTemplateRef } from 'vue'

import { industrialTemplates } from '../src/templates/industrial'

defineOptions({ name: 'EditorHostExample' })

const frame = useTemplateRef('frame')
const channel = 'meta2d-editor/v1'
const origin = window.location.origin
const status = ref('正在连接编辑器')
const dirty = ref(false)
const reject = ref(false)
const drafts = new Map<string, unknown>()
let request = 0
let current = ''

function send(payload: Record<string, unknown>) {
  frame.value?.contentWindow?.postMessage({ channel, ...payload }, origin)
}
function load(documentId: string) {
  const template = industrialTemplates.find(item => item.id === documentId)
  const catalog = documentId === 'water'
    ? [{ id: 'P102', name: '提升泵', points: [{ id: 'FT102', name: '流量', unit: 'm³/h' }] }]
    : []
  send({ type: 'load', requestId: String(++request), documentId, diagram: drafts.get(documentId) ?? template?.build(), catalog })
}

async function receive(event: MessageEvent) {
  if (event.origin !== origin || event.source !== frame.value?.contentWindow || event.data?.channel !== channel) return
  const { type, requestId, documentId, diagram, ok, error } = event.data
  if (type === 'ready') load('water')
  if (type === 'load-result') {
    if (ok) {
      current = documentId
      dirty.value = false
    }
    status.value = ok ? '已加载 ' + documentId : '未切换 · ' + error
  }
  if (type === 'dirty' && current === documentId) dirty.value = event.data.dirty
  if (type === 'save' && current === documentId) {
    status.value = '等待宿主确认…'
    // 示例仅保存在父页面内存。业务系统可在这里等待后端写入。
    await new Promise(resolve => setTimeout(resolve, 900))
    if (!reject.value) drafts.set(documentId, diagram)
    status.value = reject.value ? '模拟保存失败' : '宿主已接收快照'
    send({ type: 'save-result', requestId, documentId, ok: !reject.value })
  }
}
window.addEventListener('message', receive)
onBeforeUnmount(() => window.removeEventListener('message', receive))
</script>

<template>
  <main>
    <header>
      <strong>宿主示例 · 仅内存保存</strong>
      <button type="button" @click="load('water')">水处理</button>
      <button type="button" @click="load('air')">空压站</button>
      <label><input v-model="reject" type="checkbox"> 模拟失败</label>
      <span>{{ status }} {{ dirty ? '· 有未保存编辑' : '' }}</span>
    </header>
    <iframe ref="frame" src="?embed" title="SCADA 编辑器" />
  </main>
</template>

<style scoped>
main {
  display: flex;
  flex-direction: column;
  height: 100dvh;
}

header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding: 10px 16px;
  font-size: 13px;
  color: #ede9fe;
  background: #312e54;
}

button {
  padding: 5px 12px;
  border: 0;
  border-radius: 6px;
  cursor: pointer;
}

iframe {
  flex: 1;
  width: 100%;
  border: 0;
}
</style>
