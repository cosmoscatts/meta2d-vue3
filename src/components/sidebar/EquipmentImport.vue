<script setup lang="ts">
import { CatalogRowError, CSV_HEADER, parseCatalog } from '~/utils/deviceCatalog'
import { embedded } from '~/utils/editorHost'

defineOptions({ name: 'EquipmentImport' })

const { importCatalog } = useDeviceCatalog()
const { t } = useI18n()
const open = ref(false)
const raw = ref('')
const fileInput = useTemplateRef('fileInput')
const sample = JSON.stringify([{ id: 'P101', name: '提升泵', points: [
  { id: 'P101.T', name: '轴承温度', signal: 'T', unit: '℃', precision: 1 },
  { id: 'P101.P', name: '出口压力', signal: 'P', unit: 'MPa', precision: 2 },
  { id: 'P101.F', name: '出口流量', signal: 'F', unit: 'm³/h', precision: 1 },
] }], null, 2)

const csvSample = [
  CSV_HEADER,
  'P101,提升泵,P101.T,轴承温度,T,℃,1',
  'P101,提升泵,P101.P,出口压力,P,MPa,2',
  'P101,提升泵,P101.F,出口流量,F,m³/h,1',
].join('\n')
const preview = computed(() => {
  if (!raw.value.trim()) return
  try {
    if (new Blob([raw.value]).size > 1024 * 1024) throw new Error('size')
    const devices = parseCatalog(raw.value)
    const points = devices.reduce((sum, device) => sum + device.points.length, 0)
    const rows = devices.slice(0, 3).flatMap(device => device.points.slice(0, 3).map(point => ({
      device: device.name,
      id: point.id,
      label: point.name,
      unit: point.unit,
    }))).slice(0, 3)
    return { devices, points, rows }
  } catch (error) {
    return { error: error instanceof CatalogRowError
      ? t('data.csvError', { line: error.line, hint: t(`data.csv.${error.message}`) })
      : t('data.invalid') }
  }
})

async function readFile() {
  const input = fileInput.value
  const file = input?.files?.[0]
  if (!file || !input) return
  raw.value = input.value = ''
  try {
    if (file.size > 1024 * 1024) throw new Error('size')
    raw.value = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
  } catch {
    Message.error(t('data.invalid'))
  }
}

function save() {
  try {
    if (!preview.value?.devices) return false
    importCatalog(preview.value.devices)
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
  <a-modal v-model:visible="open" :title="t('data.import')" :ok-button-props="{ disabled: !preview?.devices }" @before-ok="save">
    <p>{{ t(embedded ? 'host.catalog' : 'data.replace') }}</p>
    <input
      ref="fileInput"
      hidden
      type="file"
      accept=".json,.csv,.tsv"
      @change="readFile"
    >
    <div flex gap-2 mb-3>
      <a-button size="small" @click="fileInput?.click()">{{ t('data.file') }}</a-button>
      <a-button size="small" @click="raw = sample">{{ t('data.sample') }}</a-button>
      <a-button size="small" @click="raw = csvSample">{{ t('data.csvSample') }}</a-button>
    </div>
    <a-textarea v-model="raw" :auto-size="{ minRows: 6, maxRows: 10 }" :placeholder="sample" />
    <div
      v-if="preview?.error"
      role="alert"
      mt-3
      text-sm
      text-red-500
    >
      {{ preview.error }}
    </div>
    <div v-else-if="preview?.devices" mt-3 text-xs>
      <strong>{{ t('data.summary', { devices: preview.devices.length, points: preview.points }) }}</strong>
      <div
        v-for="row in preview.rows"
        :key="row.id"
        flex
        gap-3
        mt-2
      >
        <code truncate text-accent>{{ row.id }}</code>
        <span truncate>{{ row.device }} · {{ row.label }} {{ row.unit }}</span>
      </div>
    </div>
  </a-modal>
</template>
