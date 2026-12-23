<script setup lang="ts">
defineOptions({ name: 'EquipmentImport' })

const { importCatalog } = useDeviceCatalog()
const { t } = useI18n()
const open = ref(false)
const raw = ref('')
const fileInput = useTemplateRef('fileInput')
const sample = JSON.stringify([{ id: 'P101', name: '提升泵', points: [
  { id: 'P101.T', name: '轴承温度', signal: 'T', unit: '℃', precision: 1 },
] }], null, 2)

async function readFile() {
  const input = fileInput.value
  const file = input?.files?.[0]
  if (!file || !input) return
  input.value = ''
  try {
    if (file.size > 1024 * 1024) throw new Error('size')
    raw.value = await file.text()
  } catch {
    Message.error(t('data.invalid'))
  }
}

function save() {
  try {
    importCatalog(raw.value)
    open.value = false
    Message.success(t('data.saved'))
    return true
  } catch {
    Message.error(t('data.invalid'))
    return false
  }
}
</script>

<template>
  <a-button long size="small" class="mb-3" @click="open = true">{{ t('data.import') }}</a-button>
  <a-modal v-model:visible="open" :title="t('data.import')" :ok-button-props="{ disabled: !raw.trim() }" @before-ok="save">
    <p>{{ t('data.replace') }}</p>
    <input
      ref="fileInput"
      hidden
      type="file"
      accept=".json"
      @change="readFile"
    >
    <div flex gap-2 mb-3>
      <a-button size="small" @click="fileInput?.click()">{{ t('data.file') }}</a-button>
      <a-button size="small" @click="raw = sample">{{ t('data.sample') }}</a-button>
    </div>
    <a-textarea v-model="raw" :auto-size="{ minRows: 10, maxRows: 16 }" :placeholder="sample" />
  </a-modal>
</template>
