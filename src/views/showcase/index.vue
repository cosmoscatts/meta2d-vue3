<script setup lang="ts">
import { diagramTemplates, getTemplateById } from '~/templates'

import TemplateThumbnail from '~/components/modals/TemplateThumbnail.vue'
import ScadaViewer from '~/runtime/ScadaViewer.vue'

defineOptions({ name: 'ShowcasePage' })
const { t, toggleLocale, isZh } = useI18n()
const { isDark, toggleDark } = useTheme()
const selected = getTemplateById(new URLSearchParams(location.search).get('demo') || '')
const diagram = computed(() => selected?.build())
const playing = ref(true)
const readings = shallowRef<{ label: string; value: string; color?: string }[]>([])
const alerts = ref(0)
const viewer = useTemplateRef('viewer')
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
      <span v-if="alerts" class="warning">{{ t('demo.alerts') }} {{ alerts }}</span>
      <span class="spacer" />
      <button v-if="diagram.pens.some(p => p.tags?.includes('hasPointId'))" type="button" @click="playing = !playing">{{ t(playing ? 'demo.pause' : 'demo.play') }}</button>
      <button type="button" @click="viewer?.fit()">{{ t('demo.fit') }}</button>
      <a class="edit" :href="`?edit=${selected.id}`">{{ t('demo.edit') }}</a>
    </header>
    <div class="screen">
      <ScadaViewer
        ref="viewer"
        :diagram
        :simulate="playing"
        @alerts="alerts = $event.length"
        @readings="readings = $event"
      />
    </div>
    <div v-if="readings.length" class="readings">
      <strong>{{ t(selected.nameKey) }}</strong>
      <div v-for="(row, index) in readings" :key="index">
        {{ row.label }} <b>{{ row.value }}</b>
      </div>
    </div>
    <footer>{{ t('demo.notice') }}</footer>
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

.demo header {
  padding: 10px 16px;
}

.screen {
  flex: 1;
  min-height: 0;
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

  .demo header {
    gap: 4px;
    padding: 6px;
    font-size: 12px;
  }

  .demo-logo,
  .demo header strong {
    display: none;
  }

  footer {
    padding: 4px;
  }
}
</style>
