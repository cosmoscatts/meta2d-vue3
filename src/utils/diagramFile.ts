import type { Meta2dData } from '@meta2d/core'

import { restorePointColor } from '~/runtime/design'
import { checkTimeout, checkVersion, readRules, SCHEMA_VERSION } from '~/runtime/schema'
import type { ExtendedMeta2dData } from '~/types'

// 文件只导入静态图形和测点映射。脚本、事件、网络、HTML 及第三方运行时对象不进入工作区。
const CANVAS_FIELDS = new Set('defaultStaleTimeout name fromArrow toArrow width height x y origin center scale minScale maxScale disableScale grid gridColor gridStyle gridSize gridRotate rule ruleColor background fixedBackground templateTheme color paths payloadMapping editorActiveColor editorHoverColor'.split(' '))
const PEN_FIELDS = new Set(('id name parentId children tags layerName type x y z width height rotate visible locked disableInput disableAnchor disableRotate disableSize disableMove disableMouseEvents disableDock disableSelect showChildIndex '
  + 'list anchors connectedLines lineName lineWidth lineDash lineDashOffset lineCap lineJoin lineSmooth lineGradientColors lineTop lineLeft offsetX borderWidth borderColor borderRadius dash path pathId close fromArrow toArrow fromArrowSize toArrowSize fromArrowColor toArrowColor '
  + 'color background hoverColor activeColor fillStyle strokeStyle globalAlpha shadowColor shadowBlur shadowOffsetX shadowOffsetY gradientColors bkType gradientRadius gradientFromColor gradientToColor gradientAngle '
  + 'text textAlign textBaseline textColor textBackground textWidth textHeight textLeft textTop textFlip textRotate textDecoration activeTextColor hoverTextColor fontFamily fontSize fontStyle fontWeight lineHeight whiteSpace ellipsis paddingTop paddingBottom paddingLeft paddingRight '
  + 'icon iconFamily iconSize iconColor iconWidth iconHeight iconRotate iconAlign iconLeft iconTop image imageRatio flipX flipY '
  + 'autoPlay animateColor animateSpan animateCycle animateLineDash animateReverse animateLineWidth animateDotSize lineAnimateType keepAnimateState '
  + 'dataId sourceKey statusKey staleTimeout unit precision machineKind sampleRange alertConfig').split(' '))
const NESTED_FIELDS = new Set('id text x y z width height radius penId anchor anchorId connectTo prev next prevNextType distance lineId lineAnchor enabled min max alertColor normalColor listPath idPath valuePath timePath hidden flag rotate'.split(' '))
const SHAPES = new Set('rectangle square circle ellipse cloud cube diamond file hexagon leftArrow rightArrow twowayArrow pentagon pentagram people triangle image text line combine mindLine mindNode activityFinal forkH forkV swimlaneH swimlaneV andGate orGate xorGate basicEvent conditionalEvent event forbiddenGate priorityAndGate switchEvent transferSymbol unexpandedEvent votingGate flowComment flowData flowDb flowDisplay flowDocument flowExternStorage flowInternalStorage flowManually flowParallel flowQueue flowSubprocess interfaceClass lifeline sequenceFocus simpleClass message'.split(' '))

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function validId(id: unknown): id is string {
  return typeof id === 'string' && !!id && !(id in Object.prototype)
}

function pick(data: Record<string, unknown>, fields: Set<string>, depth = 0): Record<string, unknown> {
  if (depth > 8) throw new Error('Invalid geometry')
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(data)) {
    if (!fields.has(key)) continue
    if (key === 'paths') {
      if (record(value)) out.paths = Object.fromEntries(Object.entries(value).filter(([k, v]) => validId(k) && typeof v === 'string'))
    } else if (key === 'image') {
      if (typeof value === 'string' && /^data:image\/(?:png|gif|jpeg|webp|bmp|svg\+xml)[;,]/i.test(value)) out.image = value
    } else if (Array.isArray(value)) {
      out[key] = value.map(item => record(item) ? pick(item, NESTED_FIELDS, depth + 1) : item)
        .filter(item => typeof item === 'string' || Number.isFinite(item) || record(item))
    } else if (record(value)) {
      out[key] = pick(value, NESTED_FIELDS, depth + 1)
    } else if (typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)) {
      out[key] = value
    }
  }
  return out
}

export function parseDiagramFile(text: string): ExtendedMeta2dData {
  const raw: unknown = JSON.parse(text)
  if (!record(raw) || !Array.isArray(raw.pens)) throw new Error('Invalid diagram')
  checkVersion(raw)
  checkTimeout(raw.defaultStaleTimeout)
  for (const key of ['name', 'background', 'color', 'gridColor', 'ruleColor', 'editorActiveColor', 'editorHoverColor', 'fromArrow', 'toArrow']) {
    if (raw[key] != null && typeof raw[key] !== 'string') throw new Error('Invalid style')
  }
  if (raw.payloadMapping != null && (!record(raw.payloadMapping) || Object.values(raw.payloadMapping).some(value => typeof value !== 'string'))) {
    throw new Error('Invalid payload mapping')
  }
  for (const key of ['x', 'y', 'width', 'height', 'scale', 'gridSize', 'gridRotate', 'minScale', 'maxScale']) {
    if (raw[key] != null && !Number.isFinite(raw[key])) throw new Error('Invalid viewport')
  }
  if (typeof raw.scale === 'number' && raw.scale <= 0) throw new Error('Invalid scale')
  if (typeof raw.gridSize === 'number' && raw.gridSize <= 0) throw new Error('Invalid grid')
  for (const key of ['origin', 'center']) {
    const point = raw[key]
    if (point != null && (!record(point) || !Number.isFinite(point.x) || !Number.isFinite(point.y))) throw new Error('Invalid origin')
  }
  const ids = new Set<string>()
  const pens = raw.pens.map((item: unknown) => {
    if (!record(item) || typeof item.name !== 'string' || (!SHAPES.has(item.name) && !/^point-(?:combine|group)-[\w-]+$/.test(item.name))) throw new Error('Unsupported shape')
    if (item.id != null) {
      if (!validId(item.id) || ids.has(item.id)) throw new Error('Invalid id')
      ids.add(item.id)
    }
    for (const key of ['x', 'y', 'width', 'height', 'rotate']) {
      if (item[key] != null && !Number.isFinite(item[key])) throw new Error('Invalid position')
    }
    for (const key of ['tags', 'children']) {
      if (item[key] != null && (!Array.isArray(item[key]) || !item[key].every(v => typeof v === 'string'))) throw new Error('Invalid group')
    }
    for (const key of ['anchors', 'connectedLines', 'list']) {
      const rows = item[key]
      if (rows != null && (!Array.isArray(rows) || !rows.every(record))) throw new Error('Invalid geometry')
    }
    if (item.sampleRange != null && (!Array.isArray(item.sampleRange) || item.sampleRange.length !== 2 || !item.sampleRange.every(Number.isFinite))) throw new Error('Invalid range')
    if (Array.isArray(item.anchors) && item.anchors.some(anchor => !Number.isFinite(anchor.x) || !Number.isFinite(anchor.y))) throw new Error('Invalid anchor')
    if (item.parentId && !validId(item.parentId)) throw new Error('Invalid parent')
    checkTimeout(item.staleTimeout)
    for (const key of ['sourceKey', 'statusKey', 'dataId']) {
      if (item[key] != null && typeof item[key] !== 'string') throw new Error('Invalid binding')
    }
    restorePointColor(item)
    const pen = pick(item, PEN_FIELDS)
    if (item.stateRules !== undefined) {
      if (Array.isArray(item.children) && item.children.length && !item.machineKind) throw new Error('Unsupported group rules')
      pen.stateRules = readRules(item.stateRules, item.machineKind ? 'machine' : item.type === 1 ? 'line' : 'shape')
    }
    if (!pen.layerName && typeof item.title === 'string') pen.layerName = item.title
    return pen
  })
  const byId = new Map(pens.map(p => [p.id, p]))
  for (const pen of pens) {
    const seen = new Set([pen.id])
    let parent = pen.parentId
    while (parent) {
      if (!byId.has(parent) || seen.has(parent) || seen.size > 64) throw new Error('Invalid group')
      seen.add(parent)
      parent = byId.get(parent)?.parentId
    }
    if (Array.isArray(pen.children) && pen.children.some(id => !validId(id) || !pen.id || byId.get(id)?.parentId !== pen.id)) throw new Error('Invalid children')
  }
  return { schemaVersion: SCHEMA_VERSION, x: 0, y: 0, scale: 1, origin: { x: 0, y: 0 }, center: { x: 0, y: 0 }, ...pick(raw, CANVAS_FIELDS), pens } as ExtendedMeta2dData
}

// 连接凭据和请求内容只留在当前运行实例。分享文件与预览均不携带连接配置。
export function withoutConnections(data: Meta2dData): ExtendedMeta2dData {
  checkVersion(data as ExtendedMeta2dData)
  const copy = { ...data, schemaVersion: SCHEMA_VERSION }
  for (const key of ['initJs', 'lineAnimateDraws', 'websocket', 'websocketProtocols', 'mqtt', 'mqttTopics', 'mqttOptions', 'http', 'httpHeaders', 'httpTimeInterval', 'https', 'networks', 'network', 'socketCbJs', 'editorConnection']) {
    Reflect.deleteProperty(copy, key)
  }
  return copy
}

function publicUrl(url?: string) {
  if (!url) return
  try {
    const parsed = new URL(url)
    if (!['http:', 'https:', 'ws:', 'wss:'].includes(parsed.protocol)) return
    return parsed.origin + parsed.pathname
  } catch {
    return undefined
  }
}

// 只保存待用户手动启动的连接信息，避免打开本地图纸时自动发出请求。
export function projectSnapshot(data: ExtendedMeta2dData): ExtendedMeta2dData {
  const copy = withoutConnections(data)
  const previous = data.editorConnection
  const request = data.https?.[0]
  copy.editorConnection = {
    websocket: publicUrl(data.websocket ?? previous?.websocket),
    mqtt: publicUrl(data.mqtt ?? previous?.mqtt),
    topics: data.mqttTopics ?? previous?.topics,
    http: publicUrl(request?.http ?? data.http ?? previous?.http),
    method: (request?.method ?? previous?.method) === 'POST' ? 'POST' : 'GET',
    interval: request?.httpTimeInterval ?? data.httpTimeInterval ?? previous?.interval,
  }
  return copy
}
