/**
 * 连线起止箭头选择
 */
import { PenType } from '@meta2d/core'

export interface ArrowOption {
  icon: string
  value: string
}

const ARROW_TYPES = [
  'triangle',
  'diamond',
  'circle',
  'lineDown',
  'lineUp',
  'triangleSolid',
  'diamondSolid',
  'circleSolid',
  'line',
] as const

function createArrowOptions(direction: 'from' | 'to'): ArrowOption[] {
  return [
    { icon: '#l-line', value: '' },
    ...ARROW_TYPES.map(value => ({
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

export function useFromArrow() {
  const currentFromArrow = ref('')

  function changeFromArrow(value: string) {
    currentFromArrow.value = value
    applyArrowToActiveLines('fromArrow', value)
  }

  return {
    currentFromArrow,
    fromArrows: FROM_ARROWS,
    changeFromArrow,
  }
}

export function useToArrow() {
  const currentToArrow = ref('')

  function changeToArrow(value: string) {
    currentToArrow.value = value
    applyArrowToActiveLines('toArrow', value)
  }

  return {
    currentToArrow,
    toArrows: TO_ARROWS,
    changeToArrow,
  }
}
