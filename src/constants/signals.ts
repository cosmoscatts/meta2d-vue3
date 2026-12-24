export interface SignalSpec {
  key: string
  nameText: string
  enLabel: string
  unit: string
  valueText: string
  enValueText: string
  icon: string
  lightBg: string
  darkBg: string
}

/**
 * 全局内置信号单一注册表：
 * 新增工业信号只需在此追加 1 条配置，左侧信号库、属性下拉、实时单位、
 * 亮暗卡片配色、点表导入与中英文词条均自动生效。
 */
export const SIGNAL_REGISTRY: readonly SignalSpec[] = [
  // 振动与旋转机械
  { key: 'A', nameText: '加速度', enLabel: 'Acceleration', unit: 'm/s²', valueText: '测点值（m/s²）', enValueText: 'Value (m/s²)', icon: 'i-lucide:gauge', lightBg: '#F5E8FF', darkBg: '#271A38' },
  { key: 'V', nameText: '速度', enLabel: 'Velocity', unit: 'm/s', valueText: '测点值（m/s）', enValueText: 'Value (m/s)', icon: 'i-lucide:wind', lightBg: '#E8F3FF', darkBg: '#17253B' },
  { key: 'D', nameText: '位移', enLabel: 'Displacement', unit: 'm', valueText: '测点值（m）', enValueText: 'Value (m)', icon: 'i-lucide:waves', lightBg: '#E8FFEA', darkBg: '#132A1C' },
  { key: 'S', nameText: '转速', enLabel: 'Speed', unit: 'rpm', valueText: '测点值（rpm）', enValueText: 'Value (rpm)', icon: 'i-lucide:rotate-cw', lightBg: '#EEF2FF', darkBg: '#1B223C' },
  // 过程工艺
  { key: 'T', nameText: '温度', enLabel: 'Temperature', unit: '℃', valueText: '测点值（℃）', enValueText: 'Value (℃)', icon: 'i-lucide:thermometer', lightBg: '#FFF7E8', darkBg: '#2C2214' },
  { key: 'P', nameText: '压力', enLabel: 'Pressure', unit: 'MPa', valueText: '测点值（MPa）', enValueText: 'Value (MPa)', icon: 'i-lucide:circle-gauge', lightBg: '#FFF0F6', darkBg: '#301928' },
  { key: 'F', nameText: '流量', enLabel: 'Flow', unit: 'm³/h', valueText: '测点值（m³/h）', enValueText: 'Value (m³/h)', icon: 'i-lucide:droplets', lightBg: '#E6FAFF', darkBg: '#122933' },
  { key: 'L', nameText: '液位', enLabel: 'Level', unit: '%', valueText: '测点值（%）', enValueText: 'Value (%)', icon: 'i-lucide:waves-ladder', lightBg: '#ECFEFF', darkBg: '#122B30' },
  // 电力能耗
  { key: 'I', nameText: '电流', enLabel: 'Current', unit: 'A', valueText: '测点值（A）', enValueText: 'Value (A)', icon: 'i-lucide:zap', lightBg: '#FEFCE8', darkBg: '#2B2613' },
  { key: 'U', nameText: '电压', enLabel: 'Voltage', unit: 'V', valueText: '测点值（V）', enValueText: 'Value (V)', icon: 'i-lucide:plug-zap', lightBg: '#FFECE8', darkBg: '#2F191A' },
] as const

export type BuiltinSignalKey = (typeof SIGNAL_REGISTRY)[number]['key']

export type SignalInfo = SignalSpec

export const SIGNAL_KEYS: string[] = SIGNAL_REGISTRY.map(item => item.key)

export const SIGNAL_INFO_MAP: Record<string, SignalSpec> = Object.fromEntries(
  SIGNAL_REGISTRY.map(item => [item.key, item]),
)

export const SIGNAL_OPTIONS = SIGNAL_REGISTRY.map(item => ({
  value: item.key,
  label: item.nameText,
}))

export const SIGNAL_UNIT_MAP: Record<string, string> = Object.fromEntries(
  SIGNAL_REGISTRY.map(item => [item.key, item.unit]),
)

export const SIGNAL_CARD_FILL_PAIRS: [string, string][] = SIGNAL_REGISTRY.map(item => [item.lightBg, item.darkBg])

export const SIGNAL_GRAPHIC_LABELS: Record<string, string> = Object.fromEntries(
  SIGNAL_REGISTRY.flatMap(item => [
    [item.nameText, item.enLabel],
    [item.valueText, item.enValueText],
  ]),
)

export function getSignalSpec(key?: string): SignalSpec | undefined {
  return key && Object.hasOwn(SIGNAL_INFO_MAP, key) ? SIGNAL_INFO_MAP[key] : undefined
}

export function findSignalKeyByLabel(label?: string): string {
  if (!label) return ''
  const matched = SIGNAL_REGISTRY.find(item => item.nameText === label || item.enLabel === label)
  return matched?.key || ''
}

export function extractSignalKeyFromDataId(dataId?: string, pointId?: string): string {
  if (!dataId) return ''
  const idx = pointId && dataId.startsWith(`${pointId}-`) ? pointId.length : dataId.lastIndexOf('-')
  if (idx < 0 || idx === dataId.length - 1) return ''
  const suffix = dataId.slice(idx + 1)
  return getSignalSpec(suffix)?.key ?? ''
}
