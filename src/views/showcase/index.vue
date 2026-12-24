<script setup lang="ts">
import { sampleRows } from '~/runtime/sample'
import type { ViewerAlert, ViewerPenEvent, ViewerReading } from '~/runtime/types/viewer'
import { diagramTemplates, getTemplateById } from '~/templates'
import type { ExtendedMeta2dData } from '~/types'

import TemplateThumbnail from '~/components/modals/TemplateThumbnail.vue'
import ScadaViewer from '~/runtime/ScadaViewer.vue'

defineOptions({ name: 'ShowcasePage' })
const { t, toggleLocale, isZh } = useI18n()
const { isDark, toggleDark } = useTheme()
const selected = getTemplateById(new URLSearchParams(location.search).get('demo') || '')
const water = selected?.id === 'water'
const diagram = computed<ExtendedMeta2dData | undefined>(() => {
  const data = selected?.build() as ExtendedMeta2dData | undefined
  if (water && data) data.defaultStaleTimeout = 3
  return data
})
const playing = ref(true)
const readings = shallowRef<ViewerReading[]>([])
const alerts = shallowRef<ViewerAlert[]>([])
const viewer = useTemplateRef('viewer')
const detail = ref<ViewerPenEvent>()
const related = computed(() => readings.value.filter((row) => {
  const target = detail.value
  if (!target) return false
  if (target.kind === 'point') return row.penId === target.penId
  return target.equipmentId ? row.equipmentId === target.equipmentId : row.dataId === target.sourceKey
}))
const scenarios = ['normal', 'fault', 'interrupted'] as const
const scenario = ref<typeof scenarios[number]>('normal')
const stale = computed(() => readings.value.some(row => row.quality === 'stale'))
let tick = 0
const pumpFault = ref(false)
let waterTimer: ReturnType<typeof setInterval> | undefined

// 场景由宿主模拟，切断数据时真正停止推送，让 Viewer 自行判定超时。
function sendWater() {
  if (!water || !diagram.value || scenario.value === 'interrupted') return
  const pens = diagram.value.pens
  const rows = sampleRows(pens.filter(p => p.tags?.includes('hasPointId')), pens, tick++)
  pumpFault.value = scenario.value === 'fault'
  if (pumpFault.value) {
    for (const row of rows) {
      if (row.id === 'P102.STATUS') row.value = 2
      if (row.id === 'FT102' || row.id === 'XV103') row.value = 0
    }
  }
  viewer.value?.push(rows)
}

watch([scenario, diagram], sendWater, { flush: 'post' })
onMounted(() => {
  if (!water) return
  sendWater()
  waterTimer = setInterval(sendWater, 850)
})
onBeforeUnmount(() => clearInterval(waterTimer))
useEventListener('keydown', (event) => {
  if (event.key === 'Escape') detail.value = undefined
})
</script>

<template>
  <main v-if="selected && diagram" class="demo">
    <header>
      <img
        class="demo-logo"
        src="/logo.svg"
        width="28"
        height="28"
        alt="Meta2d"
      >
      <a href="?templates">← {{ t('demo.gallery') }}</a>
      <strong>{{ t(selected.nameKey) }}</strong>
      <span v-if="alerts.length" class="warning">{{ t('demo.alerts') }} {{ alerts.length }}</span>
      <span class="spacer" />
      <div v-if="water" class="scenarios">
        <button
          v-for="mode in scenarios"
          :key="mode"
          type="button"
          :aria-pressed="scenario === mode"
          @click="scenario = mode"
        >
          {{ t(mode === 'normal' && scenario !== mode ? 'demo.restore' : `demo.${mode}`) }}
        </button>
      </div>
      <button v-else-if="diagram.pens.some(p => p.tags?.includes('hasPointId'))" type="button" @click="playing = !playing">{{ t(playing ? 'demo.pause' : 'demo.play') }}</button>
      <button type="button" @click="viewer?.fit()">{{ t('demo.fit') }}</button>
      <a class="edit" :href="`?edit=${selected.id}`">{{ t('demo.edit') }}</a>
    </header>
    <div class="screen">
      <ScadaViewer
        ref="viewer"
        :diagram
        :simulate="!water && playing"
        @equipment-click="detail = $event"
        @point-click="detail = $event"
        @alerts="alerts = $event"
        @readings="readings = $event"
      />
    </div>
    <aside v-if="detail" class="details" :aria-label="detail.label">
      <header>
        <strong>{{ detail.label }}</strong>
        <span class="spacer" />
        <button type="button" :aria-label="t('demo.close')" @click="detail = undefined">✕</button>
      </header>
      <small>{{ detail.equipmentId || detail.sourceKey || detail.penId }}</small>
      <p v-if="water && detail.equipmentId === 'P102'" :class="{ warning: pumpFault && !stale }">
        {{ t(stale ? 'quality.stale' : pumpFault ? 'state.fault' : 'state.running') }}
      </p>
      <div v-for="row in related" :key="row.penId" class="detail-row">
        <small>{{ row.sourceKey || row.dataId }} · {{ t(`quality.${row.quality}`) }}</small>
        <strong>{{ row.value }}</strong>
        <span v-if="alerts.some(a => a.penId === row.penId)" class="warning">{{ t('demo.alerts') }}</span>
      </div>
    </aside>
    <div v-if="readings.length" class="readings">
      <strong>{{ t(selected.nameKey) }}</strong>
      <div v-for="row in readings" :key="row.penId">
        {{ row.label }} <b>{{ row.quality === 'good' ? row.value : t(`quality.${row.quality}`) }}</b>
      </div>
    </div>
    <footer>{{ t(water && scenario === 'interrupted' ? (stale ? 'demo.stale' : 'demo.wait') : 'demo.notice') }}</footer>
  </main>
  <main v-else class="catalog">
    <section>
      <header>
        <img src="/logo.svg" width="32" height="32" alt="">
        <strong text-accent>Meta2d Vue3</strong>
        <span class="spacer" />
        <button
          type="button"
          inline-flex
          items-center
          justify-center
          text-16px
          :aria-label="t('app.toggleTheme')"
          @click="toggleDark()"
        >
          <span v-if="isDark" i-lucide:moon />
          <span v-else i-lucide:sun />
        </button>
        <button type="button" @click="toggleLocale">{{ isZh ? 'English' : '简体中文' }}</button>
        <a class="edit" href="./">{{ t('demo.editor') }} ↗</a>
      </header>
      <h1>{{ t('demo.gallery') }}</h1>
      <p>{{ t('templates.subtitle') }}</p>
      <div class="cards">
        <a v-for="item in diagramTemplates" :key="item.id" :href="`?demo=${item.id}`" class="card">
          <TemplateThumbnail :template="item" />
          <strong>{{ t(item.nameKey) }} <span text-accent>↗</span></strong>
          <p>{{ t(item.descKey) }}</p>
        </a>
      </div>
    </section>
  </main>
</template>

<style scoped>
.scenarios {
  display: flex;
  gap: 3px;
  padding: 3px;
  border: 1px solid var(--c-border-base);
  border-radius: 10px;
  background: var(--c-bg-base);
}

.scenarios [aria-pressed="true"] {
  font-weight: 600;
  color: var(--c-accent);
  background: var(--c-accent-soft);
}

.details {
  position: absolute;
  right: 16px;
  bottom: 40px;
  z-index: 2;
  width: min(256px, 92vw);
  max-height: 70dvh;
  padding: 18px;
  overflow: auto;
  background: var(--c-bg-base);
  border: 1px solid var(--c-border-base);
  border-radius: 14px;
  box-shadow: 0 12px 38px #0d172d30;
  overflow-wrap: anywhere;
}

.details small {
  color: var(--c-secondary);
}

.detail-row {
  display: grid;
  gap: 6px;
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--c-border-base);
}

.detail-row strong {
  color: var(--c-accent);
  font-size: 22px;
  font-variant-numeric: tabular-nums;
}

.readings {
  display: none;
}

@media (width < 700px) and (height >= 580px) {
  .readings {
    display: grid;
    gap: 8px;
    padding: 20px;
    font-size: 16px;
  }

  .readings div {
    display: flex;
    justify-content: space-between;
    padding: 14px;
    border-radius: 10px;
    background: var(--c-bg-base);
  }

  .readings b {
    color: var(--c-accent);
    font-variant-numeric: tabular-nums;
  }
}

main {
  height: 100dvh;
  color: var(--c-text);
  background: var(--c-bg-surface);
}

.catalog {
  overflow: auto;
}

section {
  max-width: 1180px;
  margin: auto;
  padding: 24px 5% 56px;
}

h1 {
  margin: 36px 0 8px;
}

p {
  margin: 0 0 24px;
  line-height: 1.7;
  color: var(--c-secondary);
}

header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.spacer {
  flex: 1;
}

a {
  color: inherit;
  text-decoration: none;
}

button,
header a {
  padding: 8px 12px;
  border-radius: 7px;
  cursor: pointer;
}

button:hover,
header a:hover {
  color: var(--c-accent);
  background: var(--c-accent-soft);
}

.edit {
  color: white;
  background: var(--c-primary-action);
}

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: 20px;
}

.card {
  display: block;
  overflow: hidden;
  background: var(--c-bg-base);
  border: 1px solid var(--c-border-base);
  border-radius: 12px;
}

.card:hover {
  border-color: var(--c-accent);
  box-shadow: 0 6px 20px #722ed112;
}

.card svg {
  width: 100%;
  aspect-ratio: 1.85;
  border-bottom: 1px solid var(--c-border-base);
}

.card strong {
  display: block;
  margin: 18px 18px 8px;
  font-size: 16px;
}

.card p {
  margin-inline: 18px;
  font-size: 13px;
}

.demo {
  display: flex;
  flex-direction: column;
}

.demo > header {
  padding: 10px 16px;
}

.details header {
  padding: 0 0 6px;
}

.screen {
  isolation: isolate;
  flex: 1;
  min-height: 0;
}

@media (width >= 960px) {
  .screen:has(+ .details) {
    margin-right: 288px;
  }

  .details {
    bottom: 50%;
    transform: translateY(50%);
  }
}

.warning {
  color: #e65348;
}

footer {
  padding: 10px;
  text-align: center;
  font-size: 12px;
  color: var(--c-secondary);
}

@media (width < 1024px) {
  .edit {
    display: none;
  }

  .demo > header {
    gap: 4px;
    padding: 6px;
    font-size: 12px;
  }

  .demo-logo,
  .demo > header strong {
    display: none;
  }

  footer {
    padding: 4px;
  }
}
</style>
