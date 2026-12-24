import type { MachineStatus, StateRule } from '~/types'

export const SCHEMA_VERSION = 1
export const MAX_RULES = 16
export const MACHINE_STATES: MachineStatus[] = ['stopped', 'running', 'fault', 'maintenance']

export class DiagramVersionError extends Error {}

export function checkVersion(data: { schemaVersion?: unknown }) {
  const version = data.schemaVersion
  if (version !== undefined && version !== SCHEMA_VERSION) {
    throw new DiagramVersionError(typeof version === 'number' && version > SCHEMA_VERSION ? 'future' : 'invalid')
  }
}

export function checkTimeout(seconds: unknown) {
  if (seconds !== undefined && (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0 || seconds > 86400)) throw new Error('Invalid timeout')
}

export function readRules(raw: unknown, target: 'machine' | 'line' | 'shape'): StateRule[] {
  if (!Array.isArray(raw) || raw.length > MAX_RULES) throw new Error('Invalid rules')
  return raw.map((item, index) => {
    if (!item || !['eq', 'gt', 'lt', 'between', 'default'].includes(item.op)) throw new Error('Invalid comparison')
    const rule: StateRule = { op: item.op }
    if (rule.op === 'default') {
      if (index !== raw.length - 1) throw new Error('Default must be last')
    } else {
      if (!Number.isFinite(item.value)) throw new Error('Invalid value')
      rule.value = item.value
      if (rule.op === 'between') {
        if (!Number.isFinite(item.max) || item.max < item.value) throw new Error('Invalid bounds')
        rule.max = item.max
      }
    }
    if (target === 'machine') {
      if (!MACHINE_STATES.includes(item.machineStatus)) throw new Error('Invalid machine state')
      rule.machineStatus = item.machineStatus
    } else {
      if (target === 'line') {
        if (typeof item.flow !== 'boolean') throw new Error('Invalid flow')
        rule.flow = item.flow
      } else if (item.text !== undefined) {
        if (typeof item.text !== 'string' || item.text.length > 160) throw new Error('Invalid state text')
        rule.text = item.text
      }
      for (const key of ['color', 'background', 'textColor'] as const) {
        if (item[key] === undefined || (target === 'line' && key !== 'color')) continue
        if (typeof item[key] !== 'string' || !/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(item[key])) throw new Error('Invalid color')
        rule[key] = item[key]
      }
    }
    return rule
  })
}

export function matchRule(rules: StateRule[] | undefined, value: number) {
  return rules?.find((rule) => {
    switch (rule.op) {
      case 'default': return true
      case 'eq': return value === rule.value
      case 'gt': return rule.value !== undefined && value > rule.value
      case 'lt': return rule.value !== undefined && value < rule.value
      case 'between': return rule.value !== undefined && rule.max !== undefined && value >= rule.value && value <= rule.max
      default: return false
    }
  })
}
