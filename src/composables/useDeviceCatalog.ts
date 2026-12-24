import type { Device } from '~/utils/deviceCatalog'
import { DEMO_DEVICES, parseCatalog } from '~/utils/deviceCatalog'
import { embedded } from '~/utils/editorHost'

const STORAGE_KEY = 'meta2d-device-catalog'

function loadCatalog() {
  if (embedded) return []
  try {
    return parseCatalog(localStorage.getItem(STORAGE_KEY) || '[]')
  } catch {
    return []
  }
}

const { isZh } = useI18n()
const catalog = reactive(loadCatalog())
const equipOptions = computed(() => [
  ...catalog.map(d => ({ value: d.id, label: d.name })),
  ...DEMO_DEVICES.map((item, i) => isZh.value ? item : { ...item, label: 'Device ' + (i + 1) }),
])

function importCatalog(devices: Device[]) {
  if (!embedded) localStorage.setItem(STORAGE_KEY, JSON.stringify(devices))
  catalog.splice(0, catalog.length, ...devices)
}

function catalogPoint(equipId: string, pointId: string) {
  return catalog.find(d => d.id === equipId)?.points.find(p => p.id === pointId)
}

function createPointOptions(equipId: string) {
  const device = catalog.find(d => d.id === equipId)
  if (device) return device.points.map(p => ({ value: p.id, label: p.name }))
  if (!DEMO_DEVICES.some(d => d.value === equipId)) return []
  return Array.from({ length: 6 }, (_, idx) => ({
    value: `point-${idx + 1}-${equipId}`,
    label: !isZh.value ? 'Point ' + (idx + 1) : `测点${idx + 1}`,
  }))
}

export function useDeviceCatalog() {
  return { catalog, equipOptions, importCatalog, catalogPoint, createPointOptions }
}
