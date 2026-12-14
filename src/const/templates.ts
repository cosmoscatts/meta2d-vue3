import type { Meta2dData } from '@meta2d/core';
import { s8 } from '@meta2d/core';
import gaoyagangImage from '~/assets/gaoyagang.svg';
import momeijiImage from '~/assets/momeiji.svg';
import reguoluImage from '~/assets/reguolu.svg';
import { createBaseCombinePoint, signalInfoMap } from './graphics/point';
import { getDefaultBackgroundColor, getDefaultGridColor, getDefaultPenColor, getDefaultRuleColor } from './options';

export interface DiagramTemplate {
  id: string
  nameKey: string
  descKey: string
  icon: string
  accent: string
  build: () => Meta2dData
}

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
  const id = s8();
  const dataId = `${opts.pointId}-${opts.signalType}`;
  const signalInfo = signalInfoMap[opts.signalType];
  const textColor = getDefaultPenColor();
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
  );

  (pens[0] as any).layerName = `${opts.pointLabel} (${signalInfo.nameText})`;
  (pens[0] as any).x = opts.x;
  (pens[0] as any).y = opts.y;
  (pens[0] as any).width = 140;
  (pens[0] as any).height = 98;
  (pens[0] as any).alertConfig = opts.alertConfig;

  // 外框卡片：自适应亮/暗色柔和底色
  (pens[1] as any).background = isDark.value ? opts.darkBg : opts.lightBg;
  (pens[1] as any).color = '#722ED1';
  (pens[1] as any).globalAlpha = 0.92;
  (pens[1] as any).borderRadius = 0.08;

  // 文本子图元统一高对比度
  (pens[2] as any).fontWeight = 'bold';
  (pens[2] as any).fontSize = 12;
  (pens[2] as any).textColor = textColor;
  (pens[3] as any).textColor = textColor;
  (pens[4] as any).fontWeight = 'bold';
  (pens[4] as any).fontSize = 13;
  (pens[4] as any).textColor = textColor;
  (pens[5] as any).fontSize = 11;
  (pens[5] as any).textColor = '#64748B';

  // 在 140×98 卡片中 0.068×0.097 ≈ 9.5×9.5px 正圆指示灯
  (pens[7] as any).x = 0.16;
  (pens[7] as any).y = 0.325;
  (pens[7] as any).width = 0.068;
  (pens[7] as any).height = 0.097;

  pens.forEach((p: any, idx: number) => {
    if (idx > 0)
      p.parentId = id;
  });

  return pens;
}

function baseCanvasMeta(name: string): Partial<Meta2dData> {
  return {
    name,
    grid: true,
    gridSize: 15,
    gridColor: getDefaultGridColor(),
    rule: true,
    ruleColor: getDefaultRuleColor(),
    background: getDefaultBackgroundColor(),
    locked: 0,
    scale: 1,
  };
}

function buildScadaBoilerTemplate(): Meta2dData {
  const textColor = getDefaultPenColor();
  const canvasBg = getDefaultBackgroundColor();

  const p1 = buildPointGroup({
    x: 105,
    y: 416,
    equipId: 'equip-mock-1',
    pointId: 'point-1-equip-mock-1',
    pointLabel: '磨煤机转速',
    signalType: 'V',
    initialValue: '54.2 m/s',
    lightBg: '#E8F3FF',
    darkBg: '#17253B',
    alertConfig: { enabled: true, min: 35, max: 85, alertColor: '#F53F3F', normalColor: '#00B42A' },
  });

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
  });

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
  });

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
        x: 100,
        y: 196,
        width: 150,
        height: 110,
        image: momeijiImage,
        dataId: 'equip-mock-1',
        tags: ['equip-mock-1', 'hasEquipId'],
        disableInput: true,
      },
      {
        id: s8(),
        layerName: '1# 磨煤机标签',
        name: 'text',
        x: 100,
        y: 314,
        width: 150,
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
        x: 400,
        y: 186,
        width: 160,
        height: 120,
        image: reguoluImage,
        dataId: 'equip-mock-2',
        tags: ['equip-mock-2', 'hasEquipId'],
        disableInput: true,
      },
      {
        id: s8(),
        layerName: '2# 超临界热锅炉标签',
        name: 'text',
        x: 400,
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
        x: 700,
        y: 196,
        width: 150,
        height: 110,
        image: gaoyagangImage,
        dataId: 'equip-mock-3',
        tags: ['equip-mock-3', 'hasEquipId'],
        disableInput: true,
      },
      {
        id: s8(),
        layerName: '3# 汽轮机高压缸标签',
        name: 'text',
        x: 700,
        y: 314,
        width: 150,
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
        x: 256,
        y: 252,
        width: 138,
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
        textColor: '#165DFF',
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
        x: 566,
        y: 252,
        width: 128,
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
    ] as any[],
  } as Meta2dData;
}

function buildFlowchartTemplate(): Meta2dData {
  const textColor = getDefaultPenColor();
  const canvasBg = getDefaultBackgroundColor();
  return {
    ...baseCanvasMeta('智能产线审批流程'),
    pens: [
      {
        id: s8(),
        layerName: '开始：接收生产工单',
        name: 'rectangle',
        x: 340,
        y: 70,
        width: 160,
        height: 48,
        borderRadius: 0.5,
        background: '#722ED1',
        color: '#722ED1',
        text: '接收生产工单',
        textColor: '#FFFFFF',
        fontWeight: 'bold',
      },
      {
        id: s8(),
        layerName: 'AI 视觉质检扫描',
        name: 'rectangle',
        x: 340,
        y: 170,
        width: 160,
        height: 52,
        borderRadius: 0.12,
        background: isDark.value ? '#17253B' : '#E8F3FF',
        color: '#165DFF',
        text: 'AI 视觉质检扫描',
        textColor,
      },
      {
        id: s8(),
        layerName: '判断：良品率达标',
        name: 'diamond',
        x: 350,
        y: 275,
        width: 140,
        height: 84,
        background: isDark.value ? '#2C2214' : '#FFF7E8',
        color: '#FF7D00',
        text: '良品率 ≥ 99%?',
        textColor,
      },
      {
        id: s8(),
        layerName: '自动分拣返修通道',
        name: 'rectangle',
        x: 130,
        y: 420,
        width: 160,
        height: 52,
        borderRadius: 0.12,
        background: isDark.value ? '#2F191A' : '#FFECE8',
        color: '#F53F3F',
        text: '自动分拣返修通道',
        textColor,
      },
      {
        id: s8(),
        layerName: '自动打包入库发货',
        name: 'rectangle',
        x: 550,
        y: 420,
        width: 160,
        height: 52,
        borderRadius: 0.12,
        background: isDark.value ? '#132A1C' : '#E8FFEA',
        color: '#00B42A',
        text: '自动打包入库发货',
        textColor,
      },
      {
        id: s8(),
        layerName: '流程线 1',
        name: 'line',
        type: 1,
        x: 420,
        y: 118,
        width: 0,
        height: 52,
        anchors: [{ id: s8(), x: 0, y: 0 }, { id: s8(), x: 0, y: 1 }],
        lineName: 'line',
        color: textColor,
        lineWidth: 2,
        toArrow: 'triangleSolid',
      },
      {
        id: s8(),
        layerName: '流程线 2',
        name: 'line',
        type: 1,
        x: 420,
        y: 222,
        width: 0,
        height: 53,
        anchors: [{ id: s8(), x: 0, y: 0 }, { id: s8(), x: 0, y: 1 }],
        lineName: 'line',
        color: textColor,
        lineWidth: 2,
        toArrow: 'triangleSolid',
      },
      {
        id: s8(),
        layerName: '不合格分支',
        name: 'line',
        type: 1,
        x: 210,
        y: 317,
        width: 140,
        height: 103,
        anchors: [{ id: s8(), x: 1, y: 0 }, { id: s8(), x: 0, y: 0 }, { id: s8(), x: 0, y: 1 }],
        lineName: 'line',
        color: '#F53F3F',
        lineWidth: 2,
        toArrow: 'triangleSolid',
        text: '否',
        textColor: '#F53F3F',
        textBackground: canvasBg,
      },
      {
        id: s8(),
        layerName: '合格分支',
        name: 'line',
        type: 1,
        x: 490,
        y: 317,
        width: 140,
        height: 103,
        anchors: [{ id: s8(), x: 0, y: 0 }, { id: s8(), x: 1, y: 0 }, { id: s8(), x: 1, y: 1 }],
        lineName: 'line',
        color: '#00B42A',
        lineWidth: 2,
        toArrow: 'triangleSolid',
        text: '是',
        textColor: '#00B42A',
        textBackground: canvasBg,
      },
    ] as any[],
  } as Meta2dData;
}

function buildArchTopologyTemplate(): Meta2dData {
  const textColor = getDefaultPenColor();
  const canvasBg = getDefaultBackgroundColor();
  return {
    ...baseCanvasMeta('IoT 边缘采集架构拓扑'),
    pens: [
      {
        id: s8(),
        layerName: 'PLC / Modbus 边缘网关',
        name: 'rectangle',
        x: 80,
        y: 180,
        width: 150,
        height: 80,
        borderRadius: 0.14,
        background: isDark.value ? '#17253B' : '#E8F3FF',
        color: '#165DFF',
        lineWidth: 2,
        text: 'PLC / Modbus\n边缘网关',
        textColor,
        fontWeight: 'bold',
      },
      {
        id: s8(),
        layerName: 'EMQX MQTT 消息集群',
        name: 'rectangle',
        x: 320,
        y: 180,
        width: 160,
        height: 80,
        borderRadius: 0.14,
        background: isDark.value ? '#271A38' : '#F5E8FF',
        color: '#722ED1',
        lineWidth: 2,
        text: 'EMQX MQTT\n消息集群',
        textColor,
        fontWeight: 'bold',
      },
      {
        id: s8(),
        layerName: 'TDengine 时序数据库',
        name: 'rectangle',
        x: 570,
        y: 105,
        width: 160,
        height: 76,
        borderRadius: 0.14,
        background: isDark.value ? '#132A1C' : '#E8FFEA',
        color: '#00B42A',
        lineWidth: 2,
        text: 'TDengine\n时序数据库',
        textColor,
        fontWeight: 'bold',
      },
      {
        id: s8(),
        layerName: 'Meta2d Vue3 监控大屏',
        name: 'rectangle',
        x: 570,
        y: 255,
        width: 160,
        height: 76,
        borderRadius: 0.14,
        background: isDark.value ? '#2C2214' : '#FFF7E8',
        color: '#FF7D00',
        lineWidth: 2,
        text: 'Meta2d Vue3\nWeb 监控大屏',
        textColor,
        fontWeight: 'bold',
      },
      {
        id: s8(),
        layerName: 'MQTT 上报链路',
        name: 'line',
        type: 1,
        x: 230,
        y: 220,
        width: 90,
        height: 0,
        anchors: [{ id: s8(), x: 0, y: 0 }, { id: s8(), x: 1, y: 0 }],
        lineName: 'line',
        color: '#165DFF',
        lineWidth: 2.5,
        toArrow: 'triangleSolid',
        lineAnimateType: 1,
        animateColor: '#165DFF',
        animateLineDash: [6, 6],
        animateSpan: 2,
        autoPlay: true,
        text: 'MQTT',
        textColor: '#165DFF',
        textBackground: canvasBg,
        textTop: -14,
      },
      {
        id: s8(),
        layerName: '时序入库链路',
        name: 'line',
        type: 1,
        x: 480,
        y: 143,
        width: 90,
        height: 77,
        anchors: [{ id: s8(), x: 0, y: 1 }, { id: s8(), x: 1, y: 0 }],
        lineName: 'curve',
        color: '#00B42A',
        lineWidth: 2.5,
        toArrow: 'triangleSolid',
        lineAnimateType: 2,
        animateColor: '#00B42A',
        animateDotSize: 6,
        animateSpan: 2,
        autoPlay: true,
      },
      {
        id: s8(),
        layerName: 'WebSocket 实时推送',
        name: 'line',
        type: 1,
        x: 480,
        y: 220,
        width: 90,
        height: 73,
        anchors: [{ id: s8(), x: 0, y: 0 }, { id: s8(), x: 1, y: 1 }],
        lineName: 'curve',
        color: '#FF7D00',
        lineWidth: 2.5,
        toArrow: 'triangleSolid',
        lineAnimateType: 2,
        animateColor: '#FF7D00',
        animateDotSize: 6,
        animateSpan: 2,
        autoPlay: true,
        text: 'WS Push',
        textColor: '#FF7D00',
        textBackground: canvasBg,
        textTop: 14,
      },
    ] as any[],
  } as Meta2dData;
}

export const diagramTemplates: DiagramTemplate[] = [
  {
    id: 'scada-boiler',
    nameKey: 'templates.scadaName',
    descKey: 'templates.scadaDesc',
    icon: 'i-lucide:factory',
    accent: '#722ED1',
    build: buildScadaBoilerTemplate,
  },
  {
    id: 'flowchart-process',
    nameKey: 'templates.flowName',
    descKey: 'templates.flowDesc',
    icon: 'i-lucide:git-branch',
    accent: '#165DFF',
    build: buildFlowchartTemplate,
  },
  {
    id: 'arch-topology',
    nameKey: 'templates.archName',
    descKey: 'templates.archDesc',
    icon: 'i-lucide:network',
    accent: '#00B42A',
    build: buildArchTopologyTemplate,
  },
];

export function getTemplateById(id: string) {
  return diagramTemplates.find(item => item.id === id);
}

export function getDefaultTemplateData(): Meta2dData {
  return buildScadaBoilerTemplate();
}
