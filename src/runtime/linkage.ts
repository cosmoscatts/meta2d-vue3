import type { Meta2d, Pen } from '@meta2d/core'

import { MACHINE_NAMES, machineImage } from '~/graphics/machineSvg'
import type { ExtendedPen, MachineStatus } from '~/types'

import { paint } from './design'
import { MACHINE_STATES, matchRule } from './schema'

export interface LinkState {
  level?: number
  status?: MachineStatus | 'unknown'
  rotating?: boolean
}

function flow(instance: Meta2d, pen: Pen, run: boolean) {
  if (run === instance.store.animates.has(pen)) return
  if (run) instance.startAnimate([pen])
  else instance.stopAnimate([pen])
}

export function paintMachine(instance: Meta2d, pen: ExtendedPen, state: LinkState, phase: number) {
  if (!pen.machineKind || !Object.hasOwn(MACHINE_NAMES, pen.machineKind)) return
  const value = state.level ?? 0
  // 换绑或动态新增后，测量值可能先于独立状态报文抵达。
  const status = state.status ?? (pen.statusKey || pen.stateRules?.length ? 'unknown' : undefined)
  const running = status ? status === 'running' : value > 0
  state.rotating = running && (pen.machineKind === 'pump' || pen.machineKind === 'fan')
  paint(instance, pen, { image: machineImage(pen.machineKind, value, phase, status) })
}

// 状态键独立于模拟量；未配置状态的旧设备继续按原数值显示。
export function applyLink(instance: Meta2d, pen: ExtendedPen, state: LinkState, value: number | null, phase: number) {
  const rules = pen.stateRules
  const rule = value === null ? undefined : matchRule(rules, value)
  if (pen.machineKind) {
    if (pen.statusKey || rules?.length) {
      state.status = value === null ? 'unknown' : rules?.length ? rule?.machineStatus ?? 'unknown' : MACHINE_STATES[value] ?? 'unknown'
    } else if (value === null) {
      state.rotating = false
      return
    }
    paintMachine(instance, pen, state, phase)
    return
  }
  const style: Partial<Pen> = {}
  if (rule?.color) style.color = rule.color
  if (pen.type === 1) {
    flow(instance, pen, value !== null && (rules?.length ? rule?.flow === true : value > 0))
  } else if (rule) {
    if (rule.text !== undefined) style.text = rule.text
    if (rule.textColor) style.textColor = rule.textColor
    if (rule.background) style.background = rule.background
  }
  paint(instance, pen, style)
}
