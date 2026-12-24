import type { Meta2dData } from '@meta2d/core'
import { s8 } from '@meta2d/core'

import { useTheme } from '~/composables/useTheme'
import { SIGNAL_INFO_MAP } from '~/constants/signals'
import type { MachineKind } from '~/graphics/machineSvg'
import { machineImage } from '~/graphics/machineSvg'
import { createBaseCombinePoint } from '~/graphics/measurementPoint'
import { getDefaultBackgroundColor, getDefaultPenColor, getPointBorder } from '~/themes/palette'
import type { ExtendedPen, PointAlertConfig } from '~/types'

import { baseCanvasMeta } from './base'

const { isDark } = useTheme()

interface ThermalPointSpec {
  x: number
  y: number
  width?: number
  equipId: string
  pointId: string
  pointLabel: string
  signalType: 'A' | 'V' | 'D' | 'T'
  signalLabel?: string
  unit?: string
  precision?: number
  sampleRange: [number, number]
  initialValue: string
  lightBg: string
  darkBg: string
  alertConfig: PointAlertConfig
}

function buildPointGroup(opts: ThermalPointSpec) {
  const id = s8()
  const dataId = `${opts.pointId}-${opts.signalType}`
  const signalInfo = SIGNAL_INFO_MAP[opts.signalType]
  const textColor = getDefaultPenColor()
  const signalText = opts.signalLabel || signalInfo.nameText
  const pens = createBaseCombinePoint(
    opts.pointLabel,
    signalText,
    opts.initialValue,
    '—',
    {
      id,
      dataId,
      tags: [opts.equipId, opts.pointId, 'hasPointId'],
    },
  ) as ExtendedPen[]

  const cardWidth = opts.width ?? 176
  pens[0].layerName = `${opts.pointLabel} (${signalText})`
  pens[0].x = opts.x
  pens[0].y = opts.y
  pens[0].width = cardWidth
  pens[0].height = 98
  if (opts.unit !== undefined) pens[0].unit = opts.unit
  pens[0].precision = opts.precision ?? 1
  pens[0].sampleRange = opts.sampleRange
  pens[0].alertConfig = opts.alertConfig

  // 外框卡片与分割线：自适应亮/暗色柔和底色与边框
  const border = getPointBorder()
  pens[1].background = isDark.value ? opts.darkBg : opts.lightBg
  pens[1].color = border
  pens[1].globalAlpha = 0.94
  pens[1].borderRadius = 0.08
  pens[6].color = border
  pens[6].activeColor = border
  pens[6].hoverColor = border

  // 文本子图元统一高对比度
  pens[2].fontWeight = 'bold'
  pens[2].fontSize = 12
  pens[2].textColor = textColor
  pens[3].textColor = textColor
  pens[4].fontWeight = 'bold'
  pens[4].fontSize = 15
  pens[4].textColor = textColor
  pens[5].fontSize = 11
  pens[5].textColor = isDark.value ? '#A9B7CA' : '#52647D'

  // 适配 176×98 卡片的正圆指示灯（≈ 9.5×9.5px）
  pens[7].x = 0.14
  pens[7].y = 0.325
  pens[7].width = +(9.5 / cardWidth).toFixed(4)
  pens[7].height = 0.097

  pens.forEach((p, idx) => {
    if (p.name === 'text') {
      p.activeTextColor = p.hoverTextColor = p.textColor
    }
    if (idx > 0) {
      p.parentId = id
    }
  })

  return pens
}

function buildMachineUnit(opts: {
  x: number
  y: number
  labelY: number
  name: string
  kind: MachineKind
  equipId?: string
  sourceKey?: string
  initialValue?: number
  textColor: string
}): ExtendedPen[] {
  const tags = opts.equipId ? [opts.equipId, 'hasEquipId'] : ['hasEquipId']
  return [
    {
      id: s8(),
      layerName: `${opts.name} (设备)`,
      name: 'image',
      x: opts.x,
      y: opts.y,
      width: 160,
      height: 120,
      machineKind: opts.kind,
      sourceKey: opts.sourceKey,
      statusKey: opts.kind === 'tank' ? undefined : opts.equipId + '.STATUS',
      image: machineImage(opts.kind, opts.initialValue ?? 65),
      dataId: opts.equipId,
      tags,
      disableInput: true,
    },
    {
      id: s8(),
      layerName: `${opts.name}标签`,
      name: 'text',
      x: opts.x,
      y: opts.labelY,
      width: 160,
      height: 24,
      text: opts.name,
      fontSize: 13,
      fontWeight: 'bold',
      color: opts.textColor,
      textColor: opts.textColor,
    },
  ]
}

export function buildScadaBoilerTemplate(): Meta2dData {
  const dark = isDark.value
  const textColor = getDefaultPenColor()
  const mutedColor = dark ? '#94A3B8' : '#64748B'
  const dividerColor = dark ? '#243248' : '#D8E1EC'
  const canvasBg = getDefaultBackgroundColor()

  // 底部 5 路核心测点卡：x = 70..1038（宽 176，间距 22），与上方工艺回路左右精准对齐
  const pTank = buildPointGroup({
    x: 70,
    y: 506,
    equipId: 'equip-mock-tank',
    pointId: 'point-tank-level',
    pointLabel: '除氧罐液位',
    signalType: 'D',
    signalLabel: '液位',
    unit: '%',
    precision: 0,
    sampleRange: [38, 88],
    initialValue: '68 %',
    lightBg: '#E8FFEA',
    darkBg: '#132A1C',
    alertConfig: { enabled: true, min: 30, max: 84, alertColor: '#F53F3F', normalColor: '#00B42A' },
  })

  const pMill = buildPointGroup({
    x: 268,
    y: 506,
    equipId: 'equip-mock-1',
    pointId: 'point-1-equip-mock-1',
    pointLabel: '磨煤机速度',
    signalType: 'V',
    sampleRange: [32, 86],
    initialValue: '54.2 m/s',
    lightBg: '#E8F3FF',
    darkBg: '#17253B',
    alertConfig: { enabled: true, min: 35, max: 82, alertColor: '#F53F3F', normalColor: '#00B42A' },
  })

  const pBoiler = buildPointGroup({
    x: 466,
    y: 506,
    equipId: 'equip-mock-2',
    pointId: 'point-2-equip-mock-2',
    pointLabel: '锅炉温度',
    signalType: 'T',
    sampleRange: [44, 86],
    initialValue: '72.6 ℃',
    lightBg: '#FFF7E8',
    darkBg: '#2C2214',
    alertConfig: { enabled: true, min: 40, max: 82, alertColor: '#F53F3F', normalColor: '#00B42A' },
  })

  const pCylinder = buildPointGroup({
    x: 664,
    y: 506,
    equipId: 'equip-mock-3',
    pointId: 'point-3-equip-mock-3',
    pointLabel: '高压缸振动',
    signalType: 'A',
    sampleRange: [28, 82],
    initialValue: '46.8 m/s²',
    lightBg: '#F5E8FF',
    darkBg: '#271A38',
    alertConfig: { enabled: true, min: 30, max: 76, alertColor: '#F53F3F', normalColor: '#00B42A' },
  })

  const pFan = buildPointGroup({
    x: 862,
    y: 506,
    equipId: 'equip-mock-fan',
    pointId: 'point-fan-speed',
    pointLabel: '引风机转速',
    signalType: 'V',
    signalLabel: '转速',
    unit: 'rpm',
    precision: 0,
    sampleRange: [980, 1480],
    initialValue: '1240 rpm',
    lightBg: '#E8F3FF',
    darkBg: '#17253B',
    alertConfig: { enabled: true, min: 950, max: 1420, alertColor: '#F53F3F', normalColor: '#00B42A' },
  })

  const flow = (equipment: string) => ({
    sourceKey: equipment + '.STATUS',
    stateRules: [{ op: 'eq', value: 1, flow: true }, { op: 'default', flow: false }],
  })
  return {
    ...baseCanvasMeta('SCADA 热电联产监控'),
    pens: [
      // 顶部标题与状态概览区
      {
        id: s8(),
        layerName: '主标题',
        name: 'text',
        x: 70,
        y: 26,
        width: 540,
        height: 36,
        text: '热电联产机组监控',
        textAlign: 'left',
        fontSize: 22,
        fontWeight: 'bold',
        color: textColor,
        textColor,
      },
      {
        id: s8(),
        layerName: '操作提示副标题',
        name: 'text',
        x: 70,
        y: 62,
        width: 600,
        height: 22,
        text: '燃料制备   /   锅炉蒸汽   /   汽轮机组   /   给水与热网',
        textAlign: 'left',
        fontSize: 12,
        color: mutedColor,
        textColor: mutedColor,
      },
      {
        id: s8(),
        layerName: '机组状态概览',
        name: 'text',
        x: 700,
        y: 34,
        width: 340,
        height: 24,
        text: '01   /   COMBINED HEAT & POWER',
        textAlign: 'right',
        fontSize: 12,
        fontWeight: 'bold',
        color: dark ? '#A78BFA' : '#722ED1',
        textColor: dark ? '#A78BFA' : '#722ED1',
      },
      {
        id: s8(),
        layerName: '顶部分割线',
        name: 'line',
        type: 1,
        x: 70,
        y: 92,
        width: 970,
        height: 0,
        anchors: [
          { id: s8(), x: 0, y: 0 },
          { id: s8(), x: 1, y: 0 },
        ],
        lineName: 'line',
        color: dividerColor,
        lineWidth: 1,
        disableAnchor: true,
      },

      // 上排主工艺回路（y = 138，管道中心线 y = 198）
      ...buildMachineUnit({
        x: 70,
        y: 138,
        labelY: 110,
        name: '1# 磨煤机',
        kind: 'mill',
        equipId: 'equip-mock-1',
        sourceKey: pMill[0].dataId as string,
        initialValue: 54.2,
        textColor,
      }),
      ...buildMachineUnit({
        x: 340,
        y: 138,
        labelY: 110,
        name: '2# 超临界热锅炉',
        kind: 'boiler',
        equipId: 'equip-mock-2',
        sourceKey: pBoiler[0].dataId as string,
        initialValue: 72.6,
        textColor,
      }),
      ...buildMachineUnit({
        x: 610,
        y: 138,
        labelY: 110,
        name: '3# 汽轮机高压缸',
        kind: 'cylinder',
        equipId: 'equip-mock-3',
        sourceKey: pCylinder[0].dataId as string,
        initialValue: 46.8,
        textColor,
      }),
      ...buildMachineUnit({
        x: 880,
        y: 138,
        labelY: 110,
        name: '4# 烟气引风机',
        kind: 'fan',
        equipId: 'equip-mock-fan',
        sourceKey: pFan[0].dataId as string,
        initialValue: 1240,
        textColor,
      }),

      // 下排辅机闭环回路（y = 312，管道中心线 y = 372）
      ...buildMachineUnit({
        x: 70,
        y: 312,
        labelY: 434,
        name: '除氧给水罐',
        kind: 'tank',
        equipId: 'equip-mock-tank',
        sourceKey: pTank[0].dataId as string,
        initialValue: 68,
        textColor,
      }),
      ...buildMachineUnit({
        x: 340,
        y: 312,
        labelY: 434,
        name: '6# 高压给水泵',
        kind: 'pump',
        equipId: 'FWP01',
        textColor,
      }),
      ...buildMachineUnit({
        x: 610,
        y: 312,
        labelY: 434,
        name: '7# 供汽调节阀',
        kind: 'valve',
        equipId: 'TV01',
        textColor,
      }),
      ...buildMachineUnit({
        x: 880,
        y: 312,
        labelY: 434,
        name: '8# 冷却循环电机',
        kind: 'motor',
        equipId: 'M01',
        textColor,
      }),

      // 上排主管道 1：磨煤机 -> 热锅炉（煤粉输送）
      {
        id: s8(),
        layerName: '煤粉输送管道',
        name: 'line',
        type: 1,
        x: 230,
        y: 198,
        width: 110,
        height: 0,
        anchors: [
          { id: s8(), x: 0, y: 0 },
          { id: s8(), x: 1, y: 0 },
        ],
        lineName: 'line',
        color: '#3491FA',
        lineWidth: 4,
        toArrow: 'triangleSolid',
        lineAnimateType: 1,
        animateColor: '#165DFF',
        animateLineDash: [6, 6],
        animateSpan: 2,
        ...flow('equip-mock-1'),
        text: '煤粉输送',
        textColor: dark ? '#76ADFF' : '#165DFF',
        textBackground: canvasBg,
        textTop: -18,
        fontSize: 12,
        fontWeight: 'bold',
      },
      // 上排主管道 2：热锅炉 -> 高压缸（高压主蒸汽）
      {
        id: s8(),
        layerName: '高压主蒸汽管道',
        name: 'line',
        type: 1,
        x: 500,
        y: 198,
        width: 110,
        height: 0,
        anchors: [
          { id: s8(), x: 0, y: 0 },
          { id: s8(), x: 1, y: 0 },
        ],
        lineName: 'line',
        color: '#FF7D00',
        lineWidth: 4,
        toArrow: 'triangleSolid',
        lineAnimateType: 0,
        animateColor: '#F53F3F',
        animateLineWidth: 4,
        animateSpan: 2,
        ...flow('equip-mock-2'),
        text: '高压主蒸汽',
        textColor: '#EA580C',
        textBackground: canvasBg,
        textTop: -18,
        fontSize: 12,
        fontWeight: 'bold',
      },
      // 上排主管道 3：高压缸 -> 引风机（排汽引风）
      {
        id: s8(),
        layerName: '排汽引风管道',
        name: 'line',
        type: 1,
        x: 770,
        y: 198,
        width: 110,
        height: 0,
        anchors: [
          { id: s8(), x: 0, y: 0 },
          { id: s8(), x: 1, y: 0 },
        ],
        lineName: 'line',
        color: '#8B5CF6',
        lineWidth: 4,
        toArrow: 'triangleSolid',
        lineAnimateType: 2,
        animateColor: '#C4B5FD',
        animateDotSize: 4,
        animateSpan: 2,
        ...flow('equip-mock-fan'),
        text: '排汽引风',
        textColor: dark ? '#A78BFA' : '#722ED1',
        textBackground: canvasBg,
        textTop: -18,
        fontSize: 12,
        fontWeight: 'bold',
      },

      // 下排辅机管道 1：除氧给水罐 -> 高压给水泵（除氧给水）
      {
        id: s8(),
        layerName: '除氧给水管道',
        name: 'line',
        type: 1,
        x: 230,
        y: 372,
        width: 110,
        height: 0,
        anchors: [
          { id: s8(), x: 0, y: 0 },
          { id: s8(), x: 1, y: 0 },
        ],
        lineName: 'line',
        color: '#0EA5E9',
        lineWidth: 4,
        toArrow: 'triangleSolid',
        lineAnimateType: 1,
        animateColor: '#38BDF8',
        animateLineDash: [6, 6],
        animateSpan: 2,
        ...flow('FWP01'),
        text: '除氧给水',
        textColor: dark ? '#38BDF8' : '#0284C7',
        textBackground: canvasBg,
        textTop: -18,
        fontSize: 12,
        fontWeight: 'bold',
      },
      // 垂直给水管道：高压给水泵 -> 上行汇入热锅炉底部
      {
        id: s8(),
        layerName: '锅炉高压给水立管',
        name: 'line',
        type: 1,
        x: 420,
        y: 254,
        width: 0,
        height: 76,
        anchors: [
          { id: s8(), x: 0, y: 1 },
          { id: s8(), x: 0, y: 0 },
        ],
        lineName: 'line',
        color: '#0EA5E9',
        lineWidth: 3.5,
        toArrow: 'triangleSolid',
        lineAnimateType: 1,
        animateColor: '#38BDF8',
        animateLineDash: [5, 5],
        animateSpan: 2,
        ...flow('FWP01'),
      },
      {
        id: s8(),
        layerName: '高压给水标注',
        name: 'text',
        x: 430,
        y: 278,
        width: 72,
        height: 20,
        text: '高压给水',
        textAlign: 'left',
        fontSize: 11,
        fontWeight: 'bold',
        color: dark ? '#38BDF8' : '#0284C7',
        textColor: dark ? '#38BDF8' : '#0284C7',
      },
      // 垂直抽汽管道：汽轮机高压缸 -> 下行送至供汽调节阀
      {
        id: s8(),
        layerName: '中压抽汽立管',
        name: 'line',
        type: 1,
        x: 690,
        y: 254,
        width: 0,
        height: 68,
        anchors: [
          { id: s8(), x: 0, y: 0 },
          { id: s8(), x: 0, y: 1 },
        ],
        lineName: 'line',
        color: '#F59E0B',
        lineWidth: 3.5,
        toArrow: 'triangleSolid',
        lineAnimateType: 1,
        animateColor: '#FDE68A',
        animateLineDash: [5, 5],
        animateSpan: 2,
        ...flow('TV01'),
      },
      {
        id: s8(),
        layerName: '中压抽汽标注',
        name: 'text',
        x: 700,
        y: 276,
        width: 72,
        height: 20,
        text: '中压抽汽',
        textAlign: 'left',
        fontSize: 11,
        fontWeight: 'bold',
        color: dark ? '#FBBF24' : '#D97706',
        textColor: dark ? '#FBBF24' : '#D97706',
      },
      // 下排辅机管道 2：供汽调节阀 -> 冷却循环电机（热网循环）
      {
        id: s8(),
        layerName: '热网循环管道',
        name: 'line',
        type: 1,
        x: 770,
        y: 372,
        width: 110,
        height: 0,
        anchors: [
          { id: s8(), x: 0, y: 0 },
          { id: s8(), x: 1, y: 0 },
        ],
        lineName: 'line',
        color: '#10B981',
        lineWidth: 4,
        toArrow: 'triangleSolid',
        lineAnimateType: 2,
        animateColor: '#6EE7B7',
        animateDotSize: 4,
        animateSpan: 2,
        ...flow('M01'),
        text: '循环回水',
        textColor: dark ? '#34D399' : '#059669',
        textBackground: canvasBg,
        textTop: -18,
        fontSize: 12,
        fontWeight: 'bold',
      },

      // 底部实时遥测区分割线与标题
      {
        id: s8(),
        layerName: '遥测区分割线',
        name: 'line',
        type: 1,
        x: 70,
        y: 472,
        width: 970,
        height: 0,
        anchors: [
          { id: s8(), x: 0, y: 0 },
          { id: s8(), x: 1, y: 0 },
        ],
        lineName: 'line',
        color: dividerColor,
        lineWidth: 1,
        disableAnchor: true,
      },
      {
        id: s8(),
        layerName: '遥测区标题',
        name: 'text',
        x: 70,
        y: 478,
        width: 320,
        height: 22,
        text: '关键测点    /    PROCESS VALUES',
        textAlign: 'left',
        fontSize: 11,
        fontWeight: 'bold',
        color: mutedColor,
        textColor: mutedColor,
      },

      ...pTank,
      ...pMill,
      ...pBoiler,
      ...pCylinder,
      ...pFan,
    ] as ExtendedPen[],
  } as Meta2dData
}
