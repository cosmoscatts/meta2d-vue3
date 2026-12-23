/**
 * 连线起止箭头选择
 */
import { PenType } from '@meta2d/core'

export interface ArrowOption {
  icon: string
  value: string
}

export const ARROW_LABELS: Record<string, string> = {
  triangle: '空心三角',
  diamond: '空心菱形',
  circle: '空心圆',
  lineDown: '下斜线箭头',
  lineUp: '上斜线箭头',
  triangleSolid: '实心三角',
  diamondSolid: '实心菱形',
  circleSolid: '实心圆',
  line: '单线箭头',
}

function createArrowOptions(direction: 'from' | 'to'): ArrowOption[] {
  return [
    { icon: '#l-line', value: '' },
    ...Object.keys(ARROW_LABELS).map(value => ({
      icon: `#l-${direction}-${value}`,
      value,
    })),
  ]
}

const FROM_ARROWS = createArrowOptions('from')
const TO_ARROWS = createArrowOptions('to')

function applyArrowToActiveLines(field: 'fromArrow' | 'toArrow', value: string) {
  if (!meta2d) {
    return
  }
  meta2d.store.data[field] = value
  if (!meta2d.store.active?.length) {
    return
  }
  meta2d.store.active.forEach((pen) => {
    if (pen.type === PenType.Line) {
      pen[field] = value
      meta2d.setValue(
        {
          id: pen.id,
          [field]: value,
        },
        { render: false },
      )
    }
  })
  meta2d.render()
}

export function useArrow(field: 'fromArrow' | 'toArrow') {
  const { t, graphicLabel } = useI18n()
  const arrowLabel = (value: string) => value ? graphicLabel(ARROW_LABELS[value]) : t('toolbar.noArrow')
  const currentArrow = ref('')
  function sync() {
    if (!meta2d) return
    currentArrow.value = meta2d.store.data[field] || ''
  }
  onMounted(() => {
    if (!meta2d) return
    sync()
    meta2d.on('opened', sync)
  })
  onBeforeUnmount(() => meta2d?.off('opened', sync))
  const arrows = field === 'fromArrow' ? FROM_ARROWS : TO_ARROWS

  function changeArrow(value: string) {
    currentArrow.value = value
    applyArrowToActiveLines(field, value)
  }

  return { currentArrow, arrows, changeArrow, arrowLabel }
}
