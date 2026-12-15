<script setup lang="ts">
defineOptions({ name: 'ColorPicker' })

const { hideReset = false } = defineProps<{
  hideReset?: boolean
}>()
defineEmits(['change', 'reset'])
const modelValue = defineModel<string | undefined>()

const history = ref<string[]>([])

function addHistory(visible: boolean, color: string) {
  if (!visible && color) {
    const index = history.value.indexOf(color)
    if (index !== -1) {
      history.value.splice(index, 1)
    }

    history.value.unshift(color)
  }
}

const displayColor = computed(() => {
  const val = modelValue.value?.trim()
  return val ? val.toUpperCase() : 'NONE'
})

const showReset = computed(() => !hideReset)
</script>

<template>
  <div flex items-center gap-1.5 w-full>
    <a-color-picker
      v-model="modelValue"
      :history-colors="history"
      disabled-alpha
      show-history
      show-preset
      class="flex-1 min-w-0"
      @change="(val: string) => $emit('change', val)"
      @popup-visible-change="addHistory"
    >
      <div
        h-28px
        w-full
        px-2.5
        rounded-md
        border="1 solid"
        border-base
        bg-surface
        hover:bg-active
        flex
        items-center
        gap-2
        cursor-pointer
        transition
        box-border
      >
        <span
          w-14px
          h-14px
          rounded-3px
          shrink-0
          border="1 solid"
          border-base
          :style="modelValue
            ? { backgroundColor: modelValue }
            : { backgroundImage: 'linear-gradient(45deg, #cbd5e1 25%, transparent 25%, transparent 75%, #cbd5e1 75%), linear-gradient(45deg, #cbd5e1 25%, transparent 25%, transparent 75%, #cbd5e1 75%)', backgroundSize: '8px 8px', backgroundPosition: '0 0, 4px 4px' }"
        />
        <span
          font-mono
          text-11px
          text-base
          op85
          truncate
        >
          {{ displayColor }}
        </span>
      </div>
    </a-color-picker>

    <button
      v-if="showReset"
      type="button"
      icon-button-sm
      h-28px
      w-28px
      border="1 solid"
      border-base
      op65
      hover:op100
      shrink-0
      @click="$emit('reset')"
    >
      <div i-lucide:rotate-ccw text-xs />
    </button>
  </div>
</template>
