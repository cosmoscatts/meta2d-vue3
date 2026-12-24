import { getSignalSpec } from '~/constants/signals'

export interface CatalogPoint {
  id: string
  name: string
  signal?: string
  unit?: string
  precision?: number
}

export interface Device {
  id: string
  name: string
  points: CatalogPoint[]
}

export const DEMO_DEVICES = Array.from({ length: 5 }, (_, idx) => ({
  value: `equip-mock-${idx + 1}`,
  label: `设备${idx + 1}`,
}))

function validId(id: unknown): id is string {
  return typeof id === 'string' && /^[\w.:/-]{1,96}$/.test(id) && !(id in Object.prototype)
    && !['hasPointId', 'hasEquipId', 'hasPointGroup'].includes(id) && !id.endsWith('__value') && !id.endsWith('__time')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function validName(name: unknown): name is string {
  return typeof name === 'string' && name.trim().length > 0 && name.length <= 64
}

function normalizeSignal(raw: unknown): string | undefined {
  if (raw === undefined || raw === '') return undefined
  if (typeof raw !== 'string') throw new Error('point')
  const trimmed = raw.trim()
  if (!trimmed || trimmed.length > 16 || /[\r\n\t]/.test(trimmed)) throw new Error('point')
  const upper = trimmed.toUpperCase()
  return getSignalSpec(upper) ? upper : trimmed
}

function parsePoint(point: unknown, ids: Set<string>, dataIds: Set<string>): CatalogPoint {
  if (!isRecord(point) || !validId(point.id) || ids.has(point.id) || !validName(point.name)
    || (point.unit !== undefined && (typeof point.unit !== 'string' || point.unit.length > 16))
    || (point.precision !== undefined && (typeof point.precision !== 'number' || !Number.isInteger(point.precision) || point.precision < 0 || point.precision > 6))) throw new Error('point')
  const signal = normalizeSignal(point.signal)
  // 例如 P1 + FLOW-P 和 P1-FLOW + P 会生成同一个内部编号。
  const dataId = `${point.id}-${signal ?? 'T'}`
  if (dataIds.has(dataId)) throw new Error('point')
  dataIds.add(dataId)
  ids.add(point.id)
  const { id, name, unit, precision } = point
  return { id, name, unit, precision, signal }
}

export function parseCatalog(raw: string): Device[] {
  // TSV 末尾的制表符表示空列，保留前导空行也能正确标注错误行号。
  const text = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw
  const first = text.trimStart()[0]
  if (first !== '[' && first !== '{') return parseCsv(text)
  const devices: unknown = JSON.parse(text)
  if (!Array.isArray(devices) || !devices.length || devices.length > 500) throw new Error('catalog')
  const ids = new Set(DEMO_DEVICES.map(d => d.value))
  const dataIds = new Set<string>()
  return devices.map((device: unknown) => {
    if (!isRecord(device) || !validId(device.id) || ids.has(device.id) || !validName(device.name)
      || !Array.isArray(device.points) || !device.points.length || device.points.length > 500) throw new Error('device')
    ids.add(device.id)
    const points = device.points.map(point => parsePoint(point, ids, dataIds))
    return { id: device.id, name: device.name, points }
  })
}

export class CatalogRowError extends Error {
  constructor(readonly line: number, reason: 'header' | 'columns' | 'device' | 'point') {
    super(reason)
  }
}

export const CSV_HEADER = 'equipmentId,equipmentName,pointId,pointName,signal,unit,precision'

// 支持 Excel 导出的 UTF-8 CSV、制表符粘贴和引号内的分隔符、换行及双引号。
function* readRows(text: string) {
  const separator = text.trimStart().split('\n', 1)[0].includes('\t') ? '\t' : ','
  let line = 1
  let start = 1
  let cells: string[] = []
  let field = ''
  let quoted = false
  let closed = false
  for (let i = 0; i <= text.length; i++) {
    const c = text[i] ?? '\n'
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"'
        i++
      } else if (c === '"') {
        quoted = false
        closed = true
      } else {
        field += c
        if (c === '\n') line++
      }
    } else if (c === separator || c === '\n') {
      cells.push(field.trim())
      field = ''
      closed = false
      if (c === '\n') {
        if (cells.length > 1 || cells[0]) yield { cells, line: start }
        cells = []
        start = ++line
      }
    } else if (c === '"' && !field && !closed) {
      quoted = true
    } else if (c === '"' || (closed && c.trim())) {
      throw new CatalogRowError(start, 'columns')
    } else {
      field += c
    }
  }
  if (quoted) throw new CatalogRowError(start, 'columns')
}

function parseCsv(text: string) {
  const devices = new Map<string, Device>()
  const ids = new Set(DEMO_DEVICES.map(d => d.value))
  const dataIds = new Set<string>()
  const columns = CSV_HEADER.split(',')
  const labels = ['设备编号', '设备名称', '测点编号', '测点名称', '信号', '单位', '小数位']
  let header: string[] = []
  for (const { cells, line } of readRows(text.replace(/\r\n?/g, '\n'))) {
    if (!header.length) {
      header = cells.map(key => columns[labels.indexOf(key)] ?? key)
      if (new Set(header).size !== header.length || header.some(key => !columns.includes(key))
        || columns.slice(0, 4).some(key => !header.includes(key))) throw new CatalogRowError(line, 'header')
      continue
    }
    if (cells.length !== header.length) throw new CatalogRowError(line, 'columns')
    const [id, name, pointId, pointName, signal, unit, precision] = columns.map(key => cells[header.indexOf(key)])
    let device = devices.get(id)
    if (!device) {
      if (!validId(id) || ids.has(id) || !validName(name) || devices.size >= 500) throw new CatalogRowError(line, 'device')
      device = { id, name, points: [] }
      devices.set(id, device)
      ids.add(id)
    } else if (device.name !== name) {
      throw new CatalogRowError(line, 'device')
    }
    if (device.points.length >= 500 || (precision && !/^[0-6]$/.test(precision))) throw new CatalogRowError(line, 'point')
    try {
      device.points.push(parsePoint({ id: pointId, name: pointName, signal: signal || undefined, unit: unit || undefined, precision: precision ? Number(precision) : undefined }, ids, dataIds))
    } catch {
      throw new CatalogRowError(line, 'point')
    }
  }
  if (!devices.size) throw new CatalogRowError(1, 'header')
  return [...devices.values()]
}
