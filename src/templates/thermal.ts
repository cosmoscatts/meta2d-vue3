import type { Meta2dData } from '@meta2d/core'
import { s8 } from '@meta2d/core'

import { useTheme } from '~/composables/useTheme'
import { SIGNAL_INFO_MAP } from '~/constants/signals'
import { machineImage } from '~/graphics/machineSvg'
import { createBaseCombinePoint } from '~/graphics/measurementPoint'
import { getDefaultBackgroundColor, getDefaultPenColor, getPointBorder } from '~/themes/palette'
import type { ExtendedPen, PointAlertConfig } from '~/types'

import { baseCanvasMeta } from './base'

const { isDark } = useTheme()

function buildPointGroup(opts: {
  x: number
  y: number
  equipId: string
  pointId: string
  pointLabel: string
  signalType: 'A' | 'V' | 'D' | 'T'
  initialValue: string
  lightBg: string
  darkBg: string
  alertConfig: PointAlertConfig
}) {
  const id = s8()
  const dataId = `${opts.pointId}-${opts.signalType}`
  const signalInfo = SIGNAL_INFO_MAP[opts.signalType]
  const textColor = getDefaultPenColor()
  const pens = createBaseCombinePoint(
    opts.pointLabel,
    signalInfo.nameText,
    opts.initialValue,
    '实时在线',
    {
      id,
      dataId,
      tags: [opts.equipId, opts.pointId, 'hasPointId'],
    },
  ) as ExtendedPen[]

  pens[0].layerName = `${opts.pointLabel} (${signalInfo.nameText})`
  pens[0].x = opts.x
  pens[0].y = opts.y
  pens[0].width = 140
  pens[0].height = 98
  pens[0].alertConfig = opts.alertConfig

  // 外框卡片与分割线：自适应亮/暗色柔和底色与边框
  const border = getPointBorder()
  pens[1].background = isDark.value ? opts.darkBg : opts.lightBg
  pens[1].color = border
  pens[1].globalAlpha = 0.92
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
  pens[4].fontSize = 13
  pens[4].textColor = textColor
  pens[5].fontSize = 11
  pens[5].textColor = isDark.value ? '#A9B7CA' : '#52647D'

  // 在 140×98 卡片中 0.068×0.097 ≈ 9.5×9.5px 正圆指示灯
  pens[7].x = 0.16
  pens[7].y = 0.325
  pens[7].width = 0.068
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

export function buildScadaBoilerTemplate(): Meta2dData {
  const textColor = getDefaultPenColor()
  const canvasBg = getDefaultBackgroundColor()

  const p1 = buildPointGroup({
    x: 105,
    y: 416,
    equipId: 'equip-mock-1',
    pointId: 'point-1-equip-mock-1',
    pointLabel: '磨煤机速度',
    signalType: 'V',
    initialValue: '54.2 m/s',
    lightBg: '#E8F3FF',
    darkBg: '#17253B',
    alertConfig: { enabled: true, min: 35, max: 85, alertColor: '#F53F3F', normalColor: '#00B42A' },
  })

  const p2 = buildPointGroup({
    x: 405,
    y: 416,
    equipId: 'equip-mock-2',
    pointId: 'point-2-equip-mock-2',
    pointLabel: '热锅炉温度',
    signalType: 'T',
    initialValue: '72.6 ℃',
    lightBg: '#FFF7E8',
    darkBg: '#2C2214',
    alertConfig: { enabled: true, min: 40, max: 82, alertColor: '#F53F3F', normalColor: '#00B42A' },
  })

  const p3 = buildPointGroup({
    x: 705,
    y: 416,
    equipId: 'equip-mock-3',
    pointId: 'point-3-equip-mock-3',
    pointLabel: '高压缸振动',
    signalType: 'A',
    initialValue: '46.8 m/s²',
    lightBg: '#F5E8FF',
    darkBg: '#271A38',
    alertConfig: { enabled: true, min: 30, max: 78, alertColor: '#F53F3F', normalColor: '#00B42A' },
  })

  return {
    ...baseCanvasMeta('SCADA 热电联产监控'),
    pens: [
      {
        id: s8(),
        layerName: '主标题',
        name: 'text',
        x: 230,
        y: 52,
        width: 490,
        height: 44,
        text: '热电联产机组 2D SCADA 实时监控大屏',
        fontSize: 22,
        fontWeight: 'bold',
        color: textColor,
        textColor,
      },
      {
        id: s8(),
        layerName: '操作提示副标题',
        name: 'text',
        x: 230,
        y: 96,
        width: 490,
        height: 24,
        text: '点击顶部「实时预览」→「启动模拟数据」即可体验实时遥测与越限告警',
        fontSize: 12,
        color: '#86909C',
        textColor: '#86909C',
      },
      // 设备 1：磨煤机
      {
        id: s8(),
        layerName: '1# 磨煤机 (设备)',
        name: 'image',
        x: 95,
        y: 192,
        width: 160,
        height: 120,
        machineKind: 'mill',
        sourceKey: p1[0].dataId,
        image: machineImage('mill'),
        dataId: 'equip-mock-1',
        tags: ['equip-mock-1', 'hasEquipId'],
        disableInput: true,
      },
      {
        id: s8(),
        layerName: '1# 磨煤机标签',
        name: 'text',
        x: 95,
        y: 314,
        width: 160,
        height: 26,
        text: '1# 磨煤机',
        fontSize: 14,
        fontWeight: 'bold',
        color: textColor,
        textColor,
      },
      // 设备 2：热锅炉
      {
        id: s8(),
        layerName: '2# 超临界热锅炉 (设备)',
        name: 'image',
        x: 395,
        y: 192,
        width: 160,
        height: 120,
        machineKind: 'boiler',
        sourceKey: p2[0].dataId,
        image: machineImage('boiler'),
        dataId: 'equip-mock-2',
        tags: ['equip-mock-2', 'hasEquipId'],
        disableInput: true,
      },
      {
        id: s8(),
        layerName: '2# 超临界热锅炉标签',
        name: 'text',
        x: 395,
        y: 314,
        width: 160,
        height: 26,
        text: '2# 超临界热锅炉',
        fontSize: 14,
        fontWeight: 'bold',
        color: textColor,
        textColor,
      },
      // 设备 3：高压缸
      {
        id: s8(),
        layerName: '3# 汽轮机高压缸 (设备)',
        name: 'image',
        x: 695,
        y: 192,
        width: 160,
        height: 120,
        machineKind: 'cylinder',
        sourceKey: p3[0].dataId,
        image: machineImage('cylinder'),
        dataId: 'equip-mock-3',
        tags: ['equip-mock-3', 'hasEquipId'],
        disableInput: true,
      },
      {
        id: s8(),
        layerName: '3# 汽轮机高压缸标签',
        name: 'text',
        x: 695,
        y: 314,
        width: 160,
        height: 26,
        text: '3# 汽轮机高压缸',
        fontSize: 14,
        fontWeight: 'bold',
        color: textColor,
        textColor,
      },
      // 流动管道 1：磨煤机 -> 热锅炉
      {
        id: s8(),
        layerName: '煤粉输送管道',
        name: 'line',
        type: 1,
        x: 255,
        y: 252,
        width: 140,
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
        autoPlay: true,
        text: '煤粉输送',
        textColor: isDark.value ? '#76ADFF' : '#165DFF',
        textBackground: canvasBg,
        textTop: -18,
        fontSize: 12,
        fontWeight: 'bold',
      },
      // 流动管道 2：热锅炉 -> 高压缸
      {
        id: s8(),
        layerName: '高压主蒸汽管道',
        name: 'line',
        type: 1,
        x: 555,
        y: 252,
        width: 140,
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
        autoPlay: true,
        text: '高压主蒸汽',
        textColor: '#D9531E',
        textBackground: canvasBg,
        textTop: -18,
        fontSize: 12,
        fontWeight: 'bold',
      },
      // 测点指示虚线
      {
        id: s8(),
        layerName: '1# 测点连接线',
        name: 'line',
        type: 1,
        x: 175,
        y: 344,
        width: 0,
        height: 68,
        anchors: [
          { id: s8(), x: 0, y: 0 },
          { id: s8(), x: 0, y: 1 },
        ],
        lineName: 'line',
        color: '#94A3B8',
        lineDash: [4, 4],
        lineWidth: 1.5,
      },
      {
        id: s8(),
        layerName: '2# 测点连接线',
        name: 'line',
        type: 1,
        x: 475,
        y: 344,
        width: 0,
        height: 68,
        anchors: [
          { id: s8(), x: 0, y: 0 },
          { id: s8(), x: 0, y: 1 },
        ],
        lineName: 'line',
        color: '#94A3B8',
        lineDash: [4, 4],
        lineWidth: 1.5,
      },
      {
        id: s8(),
        layerName: '3# 测点连接线',
        name: 'line',
        type: 1,
        x: 775,
        y: 344,
        width: 0,
        height: 68,
        anchors: [
          { id: s8(), x: 0, y: 0 },
          { id: s8(), x: 0, y: 1 },
        ],
        lineName: 'line',
        color: '#94A3B8',
        lineDash: [4, 4],
        lineWidth: 1.5,
      },
      ...p1,
      ...p2,
      ...p3,
    ] as ExtendedPen[],
  } as Meta2dData
}
