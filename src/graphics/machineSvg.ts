import type { MachineStatus } from '~/types'

import { INSTRUMENT_NAMES, instruments } from './instruments'

export const MACHINE_NAMES = {
  tank: '储液罐',
  pump: '离心泵',
  valve: '电动阀',
  compressor: '空压机',
  motor: '电动机',
  fan: '引风机',
  cylinder: '高压缸',
  mill: '磨煤机',
  boiler: '热锅炉',
  ...INSTRUMENT_NAMES,
}

export type MachineKind = keyof typeof MACHINE_NAMES

interface MachineState {
  status?: MachineStatus | 'unknown'
  running: boolean
  light: string
  level: number
}

// 共用 160 × 120 视图，管道中心线固定在 y=60，底座下沿位于 y=106。
const gradients = `<defs>
    <linearGradient id="metal"><stop stop-color="#7896ae"/><stop offset=".29" stop-color="#f0f9ff"/><stop offset=".69" stop-color="#bacdda"/><stop offset="1" stop-color="#6586a2"/></linearGradient>
    <linearGradient id="steel" x2="0" y2="1"><stop stop-color="#6f90ab"/><stop offset=".32" stop-color="#dceefa"/><stop offset="1" stop-color="#4f708d"/></linearGradient>
    <linearGradient id="blue" x2="0" y2="1"><stop stop-color="#63c7eb"/><stop offset=".4" stop-color="#2785bb"/><stop offset="1" stop-color="#10537d"/></linearGradient>
  </defs>`
const ticks = Array.from({ length: 7 }, (_, i) => `<path d="M91 ${32 + i * 9}h${i % 3 ? 5 : 10}"/>`).join('')
const fins = Array.from({ length: 8 }, (_, i) => `<path d="M${51 + i * 8} 40v42"/>`).join('')
const rotor = Array.from({ length: 5 }, (_, i) => `<path transform="rotate(${i * 72} 80 60)" d="M80 60Q60 35 83 37Q94 37 80 60" fill="url(#metal)"/>`).join('')
const base = '<path d="M41 88h78l8 12H33z" fill="#53738d"/><rect x="23" y="99" width="114" height="7" rx="2" fill="url(#steel)"/>'
const port = '<path d="M0 53h160v14H0z" fill="url(#steel)"/><path d="M17 47h7v26h-7zM136 47h7v26h-7z" fill="url(#metal)"/>'

const bodies: Record<MachineKind, (state: MachineState) => string> = {
  ...instruments,
  tank: ({ level }) => `<rect x="36" y="14" width="88" height="88" rx="17" fill="url(#metal)"/><path d="M43 24h74M43 92h74" stroke="#536880" stroke-width="3"/><rect x="52" y="30" width="56" height="60" rx="4" fill="#163552"/><rect x="52" y="${level}" width="56" height="${90 - level}" fill="#25bce0"/><path d="M52 ${level}h56" stroke="#a1f3ff" stroke-width="3"/><g stroke="#e5f8ff" stroke-width="2">${ticks}</g>`,
  pump: () => `<path d="M70 25h58v12H80" fill="url(#steel)"/><circle cx="80" cy="60" r="38" fill="url(#metal)"/><circle cx="80" cy="60" r="30" fill="#195473"/>`,
  valve: ({ running, light }) => `<path d="M77 25h6v35h-6zM34 35l92 50V35L34 85z" fill="url(#metal)" stroke="#617e98" stroke-width="2"/><rect x="55" y="8" width="50" height="22" rx="5" fill="url(#blue)"/><circle cx="80" cy="60" r="13" fill="#15334e"/><path d="M71 60h18" transform="rotate(${running ? 0 : 90} 80 60)" stroke="${light}" stroke-width="5"/>`,
  compressor: ({ light }) => `<rect x="21" y="18" width="118" height="81" rx="6" fill="url(#metal)"/><rect x="29" y="26" width="70" height="63" rx="3" fill="#213c56"/><path d="M38 37h52m-52 10h52m-52 10h52m-52 10h52m-52 10h52" stroke="#7695ac" stroke-width="5"/><rect x="105" y="27" width="27" height="32" rx="2" fill="#213c56"/><path d="M110 34h17" stroke="${light}" stroke-width="5"/><circle cx="113" cy="49" r="3" fill="#fc8065"/>`,
  motor: ({ light }) => `<rect x="25" y="31" width="108" height="60" rx="16" fill="url(#blue)"/><rect x="55" y="17" width="45" height="18" rx="4" fill="url(#steel)"/><path d="M39 36v50m78-50v50" stroke="#0d4f74" stroke-width="5"/><circle cx="91" cy="26" r="4" fill="${light}"/><g stroke="#8fdaeb" stroke-width="3">${fins}</g>`,
  fan: () => '<rect x="35" y="15" width="90" height="90" rx="8" fill="url(#metal)"/><circle cx="80" cy="60" r="39" fill="#15354e"/><circle cx="80" cy="60" r="31" fill="#255674"/>',
  // 水平剖分缸体、进汽口和两侧轴封。
  cylinder: ({ light }) => `
    <path d="M46 36V16h20v20m28 0V16h20v20" fill="url(#metal)"/>
    <path d="M41 14h30v7H41zm48 0h30v7H89z" fill="url(#steel)"/>
    <rect x="24" y="40" width="112" height="40" rx="6" fill="url(#steel)"/>
    <rect x="35" y="28" width="90" height="65" rx="18" fill="url(#steel)"/>
    <path d="M42 30v61m76-61v61" stroke="#435f7b" stroke-width="7"/>
    <path d="M55 29v62m11-62v62m28-62v62m11-62v62" stroke="#6887a3" stroke-width="4"/>
    <rect x="74" y="26" width="12" height="68" rx="3" fill="url(#blue)"/>
    <rect x="28" y="55" width="104" height="10" rx="3" fill="#254c69"/>
    <path d="M36 60h88" stroke="#b8d5e8" stroke-width="3" stroke-dasharray="3 9"/>
    <circle cx="80" cy="60" r="4" fill="${light}"/>`,
  // 进料斗、分离器、辊盘及驱动部。
  mill: ({ light }) => `
    <path d="M50 12h60L95 34H65z" fill="url(#metal)"/>
    <rect x="47" y="10" width="66" height="6" rx="2" fill="#466887"/>
    <path d="M58 29h44l18 15v39l-14 12H54L40 83V44z" fill="url(#metal)"/>
    <rect x="35" y="41" width="90" height="9" rx="3" fill="url(#blue)"/>
    <rect x="50" y="54" width="60" height="26" rx="6" fill="#1c3e59"/>
    <g fill="url(#steel)"><circle cx="66" cy="66" r="9"/><circle cx="94" cy="66" r="9"/></g>
    <path d="M66 62v8m28-8v8" stroke="#3d6483" stroke-width="4"/>
    <rect x="36" y="82" width="88" height="8" rx="3" fill="url(#blue)"/>
    <circle cx="80" cy="66" r="3" fill="${light}"/>`,
  // 省煤器管排与炉膛火焰区分冷热状态。
  boiler: ({ running }) => `
    <path d="M52 29V11h17v18m23 0V11h17v18" fill="url(#metal)"/>
    <path d="M49 11h23m17 0h23" stroke="#486783" stroke-width="5"/>
    <rect x="36" y="23" width="88" height="74" rx="9" fill="url(#metal)"/>
    <rect x="46" y="31" width="68" height="56" rx="5" fill="#193954"/>
    <path d="M54 40h47a5 5 0 0 1 0 10H59a5 5 0 0 0 0 10h47" fill="none" stroke="#60c7ef" stroke-width="5"/>
    <path d="M53 81q-3-7 5-14l3 7 5-7q8 7 4 14zm18 0q-2-8 7-17l3 8 5-7q7 9 3 16zm19 0q-3-7 5-14l3 7 5-7q8 7 4 14z" fill="${running ? '#ffaa48' : '#6d859c'}"/>
    <rect x="32" y="90" width="96" height="7" rx="2" fill="url(#blue)"/>`,
}

// 只缓存离散状态。高频采样时复用相同图形，避免每次都拼装和编码整个 SVG。
const STATUS_COLORS = { stopped: '#94a3b8', running: '#35e5be', fault: '#ff4757', maintenance: '#ffb43b', unknown: '#94a3b8' }
const STATUS_MARKS = { stopped: '■', running: '▶', fault: '!', maintenance: 'Ⅱ', unknown: '?' }

const images = new Map<string, string>()

export function machineImage(kind: MachineKind, value = 65, phase = 0, status?: MachineStatus | 'unknown') {
  if (!Number.isFinite(value)) value = 0
  const running = status ? status === 'running' : value > 0
  const light = status ? STATUS_COLORS[status] : running ? '#35e5be' : '#fb936f'
  const level = 90 - Math.round(Math.min(100, Math.max(0, value)) / 5) * 3
  const rotating = kind === 'pump' || kind === 'fan'
  const angle = rotating && running ? ((Math.trunc(Number.isFinite(phase) ? phase : 0) % 4 + 4) % 4) * 18 : 0
  const key = [kind, status, running, ['tank', 'pressure', 'regulator', 'level'].includes(kind) ? level : 0, angle].join('-')
  const cached = images.get(key)
  if (cached) return cached
  const body = bodies[kind]({ running, light, level, status })
  const wheel = rotating
    ? `<g transform="rotate(${angle} 80 60)">${rotor}<circle cx="80" cy="60" r="7" fill="${light}"/></g>`
    : ''
  const badge = status
    ? `<g transform="translate(134 19)"><circle r="14" fill="#10253b" stroke="${light}" stroke-width="3"/><text fill="${light}" y="6" font-family="sans-serif" font-weight="bold" font-size="17" text-anchor="middle">${STATUS_MARKS[status]}</text></g>`
    : ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="120" viewBox="0 0 160 120">
    ${gradients}${!Object.hasOwn(instruments, kind) || ['exchanger', 'filter', 'regulator'].includes(kind) ? port : ''}${['valve', 'regulator', 'breaker', 'level'].includes(kind) ? '' : base}${body}${wheel}${badge}
  </svg>`
  const image = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  images.set(key, image)
  return image
}

// 旧版高压缸由 Vite 输出为带哈希的文件，开发环境使用源文件名。
const legacyTypes = new Map<string, MachineKind>([
  ['coal-mill', 'mill'],
  ['high-pressure-cylinder', 'cylinder'],
  ['thermal-boiler', 'boiler'],
])

// 旧版生产包将另外两张小图直接嵌入 JSON。只匹配原始数据的长度和内容指纹，避免覆盖用户改色版。
function legacyInlineKind(image: string): MachineKind | undefined {
  if ((image.length !== 1432 && image.length !== 715) || !image.startsWith('data:image/svg+xml,')) return
  let hash = 0
  for (let i = 0; i < image.length; i++) hash = (Math.imul(31, hash) + image.charCodeAt(i)) | 0
  if (image.length === 1432 && hash === -973296585) return 'mill'
  if (image.length === 715 && hash === -447557759) return 'boiler'
}

export function restoreMachineImages(pens: { image?: string; machineKind?: MachineKind }[]) {
  for (const pen of pens) {
    if (!pen.image || pen.machineKind) continue
    const origin = globalThis.location?.origin
    const path = origin && pen.image.startsWith(`${origin}/`) ? pen.image.slice(origin.length) : pen.image
    const match = /^(?:\.?\/)?(?:meta2d-vue3\/)?(?:src\/)?assets\/(coal-mill|high-pressure-cylinder|thermal-boiler)(?:-[\w-]{8})?\.svg(?:\?.*)?$/.exec(path)
    const kind = match ? legacyTypes.get(match[1]) : legacyInlineKind(path)
    if (kind) {
      pen.machineKind = kind
      pen.image = machineImage(kind)
    }
  }
}
