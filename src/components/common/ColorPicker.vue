<script setup lang="ts">
defineOptions({ name: 'ColorPicker' })

const { hideReset = false, emitSame = false } = defineProps<{
  hideReset?: boolean
  emitSame?: boolean
}>()
const emit = defineEmits<{ change: [value: string]; reset: [] }>()
const modelValue = defineModel<string | undefined>()
let editing = false
let interacted = false
let emitted = false

function markInteraction(event: Event) {
  if (!editing) return
  const target = event.target as HTMLElement | null
  if (target?.closest?.('.arco-color-picker-panel')) interacted = true
}

useEventListener('pointerdown', markInteraction, { capture: true })
useEventListener('input', markInteraction, { capture: true })

// Arco 在外部回填颜色时也会触发 change，仅将用户打开面板后的操作写回图纸。
function changeColor(value: string) {
  if (!editing || value.toLowerCase() === modelValue.value?.toLowerCase()) return
  emitted = true
  modelValue.value = value
  emit('change', value)
}

const history = ref<string[]>([])

function addHistory(visible: boolean, color: string) {
  if (visible) {
    editing = true
    interacted = false
    emitted = false
    return
  }
  const shouldEmitSame = emitSame && editing && interacted && !emitted && Boolean(color)
  editing = false
  interacted = false
  emitted = false
  if (color) {
    const index = history.value.indexOf(color)
    if (index !== -1) {
      history.value.splice(index, 1)
    }

    history.value.unshift(color)
  }
  if (shouldEmitSame) {
    modelValue.value = color
    emit('change', color)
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
      :model-value="modelValue"
      :history-colors="history"
      disabled-alpha
      show-history
      show-preset
      class="flex-1 min-w-0"
      @change="changeColor"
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
