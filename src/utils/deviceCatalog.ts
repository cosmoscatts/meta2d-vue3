interface CatalogPoint {
  id: string
  name: string
  signal?: 'A' | 'V' | 'D' | 'T'
  unit?: string
  precision?: number
}

interface Device {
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
    && !['hasPointId', 'hasEquipId'].includes(id) && !id.endsWith('__value') && !id.endsWith('__time')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function validName(name: unknown): name is string {
  return typeof name === 'string' && name.trim().length > 0 && name.length <= 64
}

export function parseCatalog(raw: string): Device[] {
  const devices: unknown = JSON.parse(raw)
  if (!Array.isArray(devices) || !devices.length || devices.length > 500) throw new Error('catalog')
  const ids = new Set(DEMO_DEVICES.map(d => d.value))
  return devices.map((device: unknown) => {
    if (!isRecord(device) || !validId(device.id) || ids.has(device.id) || !validName(device.name)
      || !Array.isArray(device.points) || !device.points.length || device.points.length > 500) throw new Error('device')
    ids.add(device.id)
    const points = device.points.map((point: unknown): CatalogPoint => {
      if (!isRecord(point) || !validId(point.id) || ids.has(point.id) || !validName(point.name)
        || (point.unit !== undefined && (typeof point.unit !== 'string' || point.unit.length > 16))
        || (point.precision !== undefined && (typeof point.precision !== 'number' || !Number.isInteger(point.precision) || point.precision < 0 || point.precision > 6))
        || (point.signal !== undefined && point.signal !== 'A' && point.signal !== 'V' && point.signal !== 'D' && point.signal !== 'T')) throw new Error('point')
      ids.add(point.id)
      const { id, name, unit, precision, signal } = point
      return { id, name, unit, precision, signal }
    })
    return { id: device.id, name: device.name, points }
  })
}
