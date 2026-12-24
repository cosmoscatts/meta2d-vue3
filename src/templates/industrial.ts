import type { Meta2dData } from '@meta2d/core'
import { s8 } from '@meta2d/core'

import { useTheme } from '~/composables/useTheme'
import type { MachineKind } from '~/graphics/machineSvg'
import { machineImage } from '~/graphics/machineSvg'
import { createBaseCombinePoint } from '~/graphics/measurementPoint'
import { industrialColor, industrialPenColors } from '~/themes/industrial'
import type { ExtendedMeta2dData, ExtendedPen } from '~/types'

import type { DiagramTemplate } from './index'

const { isDark } = useTheme()

interface Station {
  kind: MachineKind
  code: string
  device?: string
  name: string
  metric: string
  unit: string
  range: [number, number]
  max?: number
  precision: number
}

const water: Station[] = [
  { kind: 'tank', code: 'LT101', device: 'TK101', name: '原水调节池', metric: '液位', unit: '%', range: [34, 87], precision: 0 },
  { kind: 'pump', code: 'FT102', device: 'P102', name: '提升泵', metric: '进水流量', unit: 'm³/h', range: [62, 98], max: 92, precision: 1 },
  { kind: 'valve', code: 'XV103', device: 'V103', name: '反洗切换阀', metric: '阀位 · 1 开 / 0 关', unit: '', range: [0, 1], precision: 0 },
  { kind: 'tank', code: 'LT104', device: 'TK104', name: '清水储罐', metric: '液位', unit: '%', range: [52, 96], max: 92, precision: 0 },
]
const air: Station[] = [
  { kind: 'compressor', code: 'TT201', name: '螺杆空压机', metric: '排气温度', unit: '℃', range: [72, 96], max: 92, precision: 1 },
  { kind: 'fan', code: 'F202', name: '后冷却风机', metric: '转速', unit: 'rpm', range: [950, 1450], precision: 0 },
  { kind: 'valve', code: 'XV203', name: '供气阀', metric: '阀位 · 1 开 / 0 关', unit: '', range: [0, 1], precision: 0 },
  { kind: 'compressor', code: 'PT204', name: '冷冻式干燥机', metric: '出口压力', unit: 'MPa', range: [0.56, 0.86], max: 0.82, precision: 2 },
]
const vibration: Station[] = [
  { kind: 'motor', code: 'VT301', name: '驱动电机', metric: '水平振动速度', unit: 'mm/s', range: [1.2, 5.2], max: 4.5, precision: 2 },
  { kind: 'pump', code: 'AT302', name: '循环泵', metric: '轴向加速度', unit: 'm/s²', range: [0.8, 2.7], max: 2.5, precision: 2 },
  { kind: 'motor', code: 'TT303', name: '辅助电机', metric: '轴承温度', unit: '℃', range: [41, 72], max: 69, precision: 1 },
  { kind: 'fan', code: 'VT304', name: '引风机', metric: '垂直振动速度', unit: 'mm/s', range: [1.1, 4.3], max: 4.5, precision: 2 },
]

function instrument(station: Station, x: number, initial: number) {
  const { code, name, unit, metric, precision, max, range } = station
  const id = s8()
  const pens = createBaseCombinePoint(name, metric, `${initial.toFixed(precision)} ${unit}`.trim(), '—', {
    id,
    dataId: code,
    tags: [station.device || '', code, 'hasPointId'],
  }) as ExtendedPen[]
  const [root, card, label, signal, value, time, divider, lamp] = pens
  Object.assign(root, { x: x - 106, y: 314, width: 212, height: 144, layerName: name, unit, precision, sampleRange: range, alertConfig: { enabled: max !== undefined, max, alertColor: '#ff867d', normalColor: '#36dbbe' } })
  Object.assign(card, { color: '#314963', background: '#162b45', globalAlpha: 1, borderRadius: 0.07 })
  Object.assign(divider, { color: '#314963' })
  Object.assign(lamp, { x: 0.075, y: 0.1, width: 0.043, height: 0.063, color: '#36dbbe', background: '#36dbbe' })
  Object.assign(label, { fontSize: 16, textColor: '#e5f0ff', fontWeight: 'bold' })
  Object.assign(signal, { fontSize: 14, textColor: '#b3c9e2' })
  Object.assign(value, { fontSize: 24, textColor: '#6fefe0', fontWeight: 'bold' })
  Object.assign(time, { fontSize: 13, textColor: '#9db5cf' })
  pens.slice(1).forEach((p) => {
    p.parentId = id
    if (p.name === 'text') p.activeTextColor = p.hoverTextColor = p.textColor
  })
  return pens
}

function buildPlant(name: string, subtitle: string, stations: Station[], accent: string): Meta2dData {
  const pens: ExtendedPen[] = []
  function add(pen: ExtendedPen) {
    pens.push({ id: s8(), ...pen })
  }
  function label(x: number, y: number, width: number, text: string, fontSize: number, textColor: string) {
    add({ name: 'text', x, y, width, height: 36, text, textColor, fontSize, fontWeight: 'bold' })
  }
  function pipe(x: number, width: number, sourceKey?: string) {
    add({ name: 'line', type: 1, lineName: 'line', x, y: 198, width, height: 0, anchors: [{ id: s8(), x: 0, y: 0 }, { id: s8(), x: 1, y: 0 }], lineWidth: 8, color: '#375676', animateColor: accent, animateSpan: 2, lineAnimateType: 2, animateDotSize: 5, autoPlay: !sourceKey, sourceKey, stateRules: sourceKey ? [{ op: 'eq', value: 1, flow: true }, { op: 'default', flow: false }] : undefined })
  }
  label(0, 0, 240, name, 25, '#ebf4ff')
  label(710, 0, 250, subtitle, 15, accent)
  add({ name: 'rectangle', x: 0, y: 57, width: 960, height: 2, lineWidth: 0, background: '#314963' })
  if (stations === water) {
    pipe(200, 80, 'P102.STATUS')
    pipe(440, 80, 'P102.STATUS')
    pipe(680, 80, 'XV103')
  } else if (stations === vibration) {
    pipe(200, 80)
    pipe(680, 80)
  } else {
    pipe(200, 560)
  }
  stations.forEach((station, i) => {
    const x = 120 + i * 240
    const { code, kind, range, max, unit } = station
    const initial = kind === 'valve' ? 1 : (range[0] + range[1]) / 2
    label(x - 80, 86, 160, code, 17, accent)
    add({ name: 'image', machineKind: kind, sourceKey: code, dataId: station.device, tags: station.device ? [station.device, 'hasEquipId'] : undefined, statusKey: station.device === 'P102' ? 'P102.STATUS' : undefined, x: x - 80, y: 138, width: 160, height: 120, image: machineImage(kind, initial), layerName: station.name, disableInput: true })
    add({ name: 'rectangle', x: x - 1, y: 266, height: 38, width: 2, lineWidth: 0, background: '#3b5875' })
    pens.push(...instrument(station, x, initial))
    const caption = max === undefined ? (kind === 'valve' ? '开关量' : kind === 'fan' ? '转速采集 · rpm' : '量程  0 – 100 %') : `上限  ${max} ${unit}`
    label(x - 108, 469, 216, caption, 13, '#9db5cf')
  })
  const dark = isDark.value
  for (const pen of pens) Object.assign(pen, industrialPenColors(pen, dark))
  return { name, templateTheme: 'industrial', scale: 1, locked: 0, grid: false, rule: false, background: industrialColor('#0d1c31', dark), pens } as ExtendedMeta2dData
}

// 配电一次图保留可单独选择的母线、馈线、开关和测点。
function buildPower(): Meta2dData {
  const pens: ExtendedPen[] = []
  const add = (pen: ExtendedPen) => pens.push({ id: s8(), ...pen })
  function label(x: number, y: number, width: number, text: string, size = 15, color = '#b3c9e2') {
    add({ name: 'text', x, y, width, height: 32, text, fontSize: size, textColor: color, fontWeight: 'bold' })
  }
  function wire(x: number, y: number, width: number, height: number, color = '#5ad9ff') {
    add({ name: 'rectangle', x, y, width, height, lineWidth: 0, background: color })
  }
  label(0, 0, 240, '配电一次系统图', 25, '#ebf4ff')
  label(665, 0, 300, '04   /   POWER DISTRIBUTION', 15, '#bea6ff')
  wire(12, 48, 936, 2, '#314963')
  label(135, 74, 204, '10 kV · 进线 01')
  wire(342, 89, 99, 3)
  for (const x of [440, 476]) {
    add({ name: 'circle', x, y: 68, width: 44, height: 44, lineWidth: 3, color: '#5ad9ff' })
  }
  label(536, 74, 230, 'T01 · 10 / 0.4 kV')
  wire(496, 112, 3, 39)
  wire(60, 150, 840, 6)
  label(56, 119, 160, '0.4 kV  Ⅰ段母线', 14, '#5ad9ff')
  const names = ['动力柜', '工艺水泵', '冷却机组', '照明回路']
  names.forEach((name, i) => {
    const x = 120 + i * 240
    const device = 'QF0' + (i + 1)
    const key = device + '.STATUS'
    wire(x - 2, 156, 4, 42)
    wire(x - 2, 258, 4, 42, '#7896b3')
    add({ name: 'image', layerName: name, x: x - 48, y: 191, width: 96, height: 72, image: machineImage('breaker'), machineKind: 'breaker', statusKey: key, dataId: device, tags: [device, 'hasEquipId'] })
    label(x + 4, 160, 106, device, 14, '#ebf4ff')
    add({ name: 'text', x: x + 10, y: 267, width: 86, height: 26, fontSize: 14, text: '—', textColor: '#9db5cf', sourceKey: key, stateRules: [
      { op: 'eq', value: 0, text: '分闸', textColor: '#9db5cf' },
      { op: 'eq', value: 1, text: '合闸', textColor: '#53e6bc' },
      { op: 'eq', value: 2, text: '故障', textColor: '#ff867d' },
      { op: 'eq', value: 3, text: '检修', textColor: '#bea6ff' },
    ] })
    const max = [160, 110, 90, 40][i]
    pens.push(...instrument({ kind: 'breaker', name, code: device + '.I', device, metric: '馈线电流', unit: 'A', precision: 1, range: [max * 0.3, max * 1.06], max }, x, max * 0.65))
    label(x - 105, 467, 210, '上限  ' + max + ' A', 13, '#9db5cf')
  })
  const dark = isDark.value
  for (const pen of pens) Object.assign(pen, industrialPenColors(pen, dark))
  return { name: '配电一次系统图', templateTheme: 'industrial', scale: 1, locked: 0, grid: false, rule: false, background: industrialColor('#0d1c31', dark), pens } as ExtendedMeta2dData
}

export const industrialTemplates: DiagramTemplate[] = [
  { id: 'water', nameKey: 'templates.water', descKey: 'templates.waterDesc', icon: 'i-lucide:waves', accent: '#0284c7', build: () => buildPlant('水处理工艺监控', '01   /   WATER TREATMENT', water, '#5ad9ff') },
  { id: 'air', nameKey: 'templates.air', descKey: 'templates.airDesc', icon: 'i-lucide:wind', accent: '#8059db', build: () => buildPlant('工厂压缩空气站', '02   /   COMPRESSED AIR', air, '#bea6ff') },
  { id: 'power', nameKey: 'templates.power', descKey: 'templates.powerDesc', icon: 'i-lucide:zap', accent: '#8059db', build: buildPower },
  { id: 'vibration', nameKey: 'templates.vibration', descKey: 'templates.vibrationDesc', icon: 'i-lucide:activity', accent: '#059669', build: () => buildPlant('旋转设备振动监测', '03   /   VIBRATION', vibration, '#53e6bc') },
]
