<script setup lang="ts">
defineOptions({ name: 'PointAlertRule' })

const enabled = defineModel<boolean>('enabled', { required: true })
const min = defineModel<number>('min')
const max = defineModel<number>('max')
const color = defineModel<string>('color', { required: true })
const emit = defineEmits<{ change: [] }>()
const { t } = useI18n()
</script>

<template>
  <!-- 阈值告警规则 -->
  <div
    my-3
    p-2.5
    rounded-lg
    border="1 solid"
    :class="enabled ? 'border-red-500/40 bg-red-500/5' : 'border-base bg-surface'"
  >
    <div flex items-center justify-between mb-2>
      <span
        text-xs
        font-semibold
        flex
        items-center
        gap-1.5
      >
        <span i-lucide:circle-alert :class="enabled ? 'text-red-500' : 'op50'" />
        {{ t('props.sectionAlert') }}
      </span>
      <a-switch v-model="enabled" size="small" @change="emit('change')" />
    </div>

    <template v-if="enabled">
      <div grid="~ cols-2 gap-2" mb-2>
        <a-input-number
          v-model="min"
          size="mini"
          hide-button
          :placeholder="t('props.alertMin')"
          @change="emit('change')"
        >
          <template #prefix>
            <span op50 text-10px>Min</span>
          </template>
        </a-input-number>
        <a-input-number
          v-model="max"
          size="mini"
          hide-button
          :placeholder="t('props.alertMax')"
          @change="emit('change')"
        >
          <template #prefix>
            <span op50 text-10px>Max</span>
          </template>
        </a-input-number>
      </div>

      <div
        flex
        items-center
        justify-between
        gap-3
        text-xs
        mb-2
      >
        <span op70 whitespace-nowrap shrink-0>{{ t('props.alertColor') }}</span>
        <ColorPicker v-model="color" hide-reset @change="emit('change')" />
      </div>

      <div text-10px op60 leading-relaxed>
        {{ t('props.alertHint') }}
      </div>
    </template>
  </div>
</template>
