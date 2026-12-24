// 与原设备共用 160 × 120 坐标和金属、烤漆渐变。
export const INSTRUMENT_NAMES = {
  transformer: '变压器',
  breaker: '断路器',
  cabinet: '配电柜',
  meter: '电表',
  exchanger: '换热器',
  coolingTower: '冷却塔',
  filter: '过滤器',
  regulator: '调节阀',
  pressure: '压力表',
  level: '液位柱',
  beacon: '三色灯',
  display: '数码状态牌',
  plc: 'PLC',
  gateway: '边缘网关',
}

const housing = '<rect x="30" y="17" width="100" height="83" rx="7" fill="url(#metal)"/><rect x="37" y="23" width="86" height="70" rx="4" fill="#183751"/>'
const scale = Array.from({ length: 11 }, (_, i) => `<path transform="rotate(${i * 24 - 120} 80 54)" d="M80 23v${i % 5 ? 5 : 9}"/>`).join('')
const modules = Array.from({ length: 5 }, (_, i) => `<g transform="translate(${43 + 16 * i} 31)"><rect width="12" height="52" rx="2" fill="url(#steel)"/><path d="M3 14h6m-6 7h6m-6 7h6m-6 7h6" stroke="#193c57" stroke-width="3"/><circle cx="6" cy="6" r="2.5" fill="#183851"/></g>`).join('')

interface DisplayState {
  running: boolean
  level: number
  light: string
  status?: string
}

export const instruments: Record<keyof typeof INSTRUMENT_NAMES, (state: DisplayState) => string> = {
  transformer: ({ light }) => `
    <path d="M46 36V12m34 24V12m34 24V12" stroke="#3a536c" stroke-width="9"/>
    <path d="M46 31V12m34 19V12m34 19V12" stroke="#96afc3" stroke-width="18" stroke-dasharray="4 3"/>
    <rect x="22" y="33" width="116" height="64" rx="6" fill="url(#steel)"/>
    <path d="M30 44h100v43H30z" fill="#213d59"/>
    <path d="M37 46v38m10-38v38m10-38v38m10-38v38m26-38v38m10-38v38m10-38v38m10-38v38" stroke="#82abc7" stroke-width="6"/>
    <path d="M74 67l9-17-1 12h5L76 82l3-15Z" fill="${light}"/>`,
  breaker: ({ running, light }) => `${housing}
    <path d="M54 17v-7m26 7v-7m26 7v-7M54 99v8m26-8v8m26-8v8" stroke="#8cabc5" stroke-width="12"/>
    <rect x="46" y="38" width="68" height="43" rx="4" fill="url(#steel)"/>
    <rect x="54" y="${running ? 41 : 62}" width="52" height="14" rx="4" fill="#12314e"/>
    <path d="M65 30h30" stroke="${light}" stroke-width="5"/>`,
  cabinet: ({ light }) => `<rect x="42" y="8" width="76" height="94" rx="4" fill="url(#metal)"/>
    <path d="M48 15h64v37H48z" fill="#223e56"/><rect x="55" y="21" width="50" height="16" fill="url(#blue)"/>
    <circle cx="99" cy="44" r="4" fill="${light}"/><path d="M51 61v17m14-12h30m-30 8h30m-30 8h30m-30 8h30" stroke="#476681" stroke-width="4"/>`,
  meter: ({ light }) => `${housing}<rect x="46" y="32" width="68" height="29" rx="2" fill="#0c2138"/>
    <text x="80" y="53" font-family="monospace" font-size="19" text-anchor="middle" fill="${light}">kWh</text>
    <path d="M50 76h12m12 0h12m12 0h12" stroke="url(#metal)" stroke-width="9"/>`,
  exchanger: ({ light }) => `<path d="M47 40V14m66 64v23" stroke="#567c99" stroke-width="16"/>
    <rect x="20" y="30" width="120" height="60" rx="27" fill="url(#steel)"/>
    <rect x="34" y="39" width="92" height="42" rx="5" fill="#143856"/>
    <path d="M40 49h65q10 0 10 10t-10 10H40" fill="none" stroke="${light}" stroke-width="5"/>
    <path d="M53 57h45m-45 20h45" stroke="#ef994b" stroke-width="4"/>`,
  coolingTower: ({ light }) => `<path d="M46 17h68q-12 40 18 80H28q30-40 18-80Z" fill="url(#metal)"/>
    <ellipse cx="80" cy="17" rx="36" ry="7" fill="#284a65"/><ellipse cx="80" cy="17" rx="24" ry="4" fill="${light}"/>
    <path d="M43 72h74l11 18H32Z" fill="url(#blue)"/><path d="M50 78h60m-65 7h70" stroke="#b1dfef" stroke-width="3"/>`,
  filter: ({ light }) => `<rect x="49" y="10" width="62" height="91" rx="23" fill="url(#metal)"/>
    <path d="M45 31h70M45 84h70" stroke="#496985" stroke-width="7"/>
    <rect x="60" y="39" width="40" height="37" rx="3" fill="url(#blue)"/>
    <path d="M64 45h32m-32 8h32m-32 8h32m-32 8h32" stroke="${light}" stroke-width="4" stroke-dasharray="4 3"/>`,
  regulator: ({ level, light }) => `<path d="M80 25v45" stroke="#48647d" stroke-width="8"/><path d="M42 34a38 25 0 0 1 76 0Z" fill="url(#blue)"/>
    <path d="M34 40 126 81V40L34 81Z" fill="url(#metal)" stroke="#526f88" stroke-width="2"/>
    <circle cx="80" cy="60" r="16" fill="#193957"/><path d="M80 60V48" transform="rotate(${(90 - level) * 3 - 90} 80 60)" stroke="${light}" stroke-width="5"/>`,
  pressure: ({ light, level }) => `<circle cx="80" cy="54" r="45" fill="url(#metal)"/><circle cx="80" cy="54" r="37" fill="#17334d"/>
    <g stroke="#afd9ea" stroke-width="2">${scale}</g><path d="M80 54V29" transform="rotate(${(90 - level) * 4 - 120} 80 54)" stroke="${light}" stroke-width="4"/><circle cx="80" cy="54" r="6" fill="url(#metal)"/>`,
  level: ({ level, light }) => `<rect x="58" y="10" width="44" height="94" rx="8" fill="url(#metal)"/>
    <rect x="65" y="21" width="30" height="73" rx="5" fill="#153651"/><rect x="69" y="${level}" width="22" height="${90 - level}" fill="${light}"/>
    <path d="M84 30h10m-10 15h10m-10 15h10m-10 15h10m-10 15h10" stroke="#d7f5ff" stroke-width="3"/>`,
  beacon: ({ running, light, status }) => `<rect x="61" y="9" width="38" height="78" rx="10" fill="#284761"/>
    <path d="M80 87v13" stroke="#56738b" stroke-width="12"/>
    ${[status === 'fault' || (!status && !running), status === 'maintenance', running].map((on, i) => `<rect x="65" y="${14 + i * 23}" width="30" height="19" rx="5" fill="${on ? light : '#526e85'}"/>`).join('')}`,
  display: ({ running, light, status }) => `${housing}<text x="80" y="68" fill="${light}" font-size="26" font-family="monospace" font-weight="bold" text-anchor="middle">${status === 'unknown' ? '--' : status === 'fault' ? 'ERR' : status === 'maintenance' ? 'SVC' : running ? 'ON' : 'OFF'}</text>`,
  plc: ({ light }) => `${housing}${modules}<path d="M49 37h65" stroke="${light}" stroke-width="5" stroke-dasharray="5 11"/>`,
  gateway: ({ light }) => `<path d="M43 55V9m74 46V9" stroke="#4a6b83" stroke-width="7" stroke-linecap="round"/>
    <rect x="19" y="47" width="122" height="48" rx="8" fill="url(#steel)"/><rect x="26" y="56" width="108" height="30" rx="4" fill="#173650"/>
    <path d="M35 72h50" stroke="#9dbfd5" stroke-dasharray="13 5" stroke-width="13"/><path d="M96 72h29" stroke="${light}" stroke-dasharray="5 5" stroke-width="6"/>`,
}
