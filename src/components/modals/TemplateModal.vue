<script setup lang="ts">
import type { DiagramTemplate } from '~/templates'
import { diagramTemplates } from '~/templates'

import TemplateThumbnail from './TemplateThumbnail.vue'

defineOptions({ name: 'TemplateModal' })

const { t } = useI18n()
const { templateModalVisible } = useEditorState()
const { applyTemplate } = useProjects()
const expanded = shallowRef<DiagramTemplate>()

async function selectTemplate(id: string) {
  if (await applyTemplate(id)) templateModalVisible.value = false
}
</script>

<template>
  <a-modal
    v-model:visible="templateModalVisible"
    :title="t(expanded?.nameKey ?? 'templates.title')"
    :footer="false"
    width="920px"
    :body-style="{ maxHeight: 'calc(95dvh - 60px)', overflowY: 'auto' }"
    @close="expanded = undefined"
  >
    <template v-if="expanded">
      <TemplateThumbnail :template="expanded" class="large-preview" />
      <div flex justify-between mt-4>
        <a-button @click="expanded = undefined">{{ t('templates.back') }}</a-button>
        <a-button type="primary" @click="selectTemplate(expanded.id)">{{ t('templates.use') }}</a-button>
      </div>
    </template>
    <template v-else>
      <div text-sm mb-4 flex justify-between>
        {{ t('templates.subtitle') }}
        <a href="?templates" target="_blank" rel="noopener" text-accent>{{ t('demo.gallery') }} ↗</a>
      </div>
      <div grid="~ cols-3 gap-4">
        <article
          v-for="tpl in diagramTemplates"
          :key="tpl.id"
          class="template-card"
          flex="~ col"
          of-hidden
        >
          <button type="button" class="thumbnail" :aria-label="`${t('templates.expand')} · ${t(tpl.nameKey)}`" @click="expanded = tpl">
            <TemplateThumbnail :template="tpl" />
            <span><span i-lucide:expand /></span>
          </button>
          <div p-3.5 flex="~ col" gap-2 flex-1>
            <div
              flex
              items-center
              gap-2
              text-sm
              font-semibold
            >
              <span :class="tpl.icon" :style="{ color: tpl.accent }" />
              {{ t(tpl.nameKey) }}
            </div>
            <div
              flex-1
              text-xs
              leading-relaxed
              mb-2
              class="description"
            >
              {{ t(tpl.descKey) }}
            </div>
            <a-button type="primary" size="small" long @click="selectTemplate(tpl.id)">{{ t('templates.use') }}</a-button>
          </div>
        </article>
      </div>
    </template>
  </a-modal>
</template>

<style scoped>
.template-card {
  background: var(--c-bg-base);
  border: 1px solid var(--c-border-base);
  border-radius: 10px;
  transition:
    border-color 150ms ease,
    box-shadow 150ms ease,
    transform 150ms var(--ease-out-expo);
}

.template-card:hover {
  border-color: var(--c-accent-border);
  box-shadow: var(--c-popup-shadow);
  transform: translateY(-1px);
}

.thumbnail {
  position: relative;
  cursor: zoom-in;
  border-bottom: 1px solid var(--c-border-base);
}

.thumbnail svg,
.large-preview {
  display: block;
  width: 100%;
  height: clamp(114px, 16.5vh, 166px);
}

.thumbnail > span {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  padding: 5px;
  background: var(--c-bg-base);
  border: 1px solid var(--c-border-base);
  border-radius: 6px;
  box-shadow: 0 2px 8px rgb(15 23 42 / 12%);
  opacity: 0.72;
  transition:
    opacity 140ms ease,
    color 140ms ease,
    transform 120ms var(--ease-out-expo);
}

.thumbnail:hover > span,
.thumbnail:focus-visible > span {
  color: var(--c-accent);
  opacity: 1;
  transform: scale(1.04);
}

.large-preview {
  height: min(60vh, 510px);
}

.description {
  color: var(--c-secondary);
}
</style>
