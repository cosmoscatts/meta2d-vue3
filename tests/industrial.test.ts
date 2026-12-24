import { describe, expect, it } from 'vitest'

import { MACHINE_NAMES, machineImage, restoreMachineImages } from '../src/graphics/machineSvg'
import { diagramTheme } from '../src/themes/diagram'
import { industrialColor, industrialPenColors } from '../src/themes/industrial'
import { collectBindings, dataReferences, planRebind } from '../src/utils/bindings'
import { CSV_HEADER, parseCatalog } from '../src/utils/deviceCatalog'

describe('设备清单', () => {
  const point = { id: 'P101.T', name: '温度', signal: 'T', precision: 0, unit: '℃' }
  const device = { id: 'P101', name: '水泵', points: [point] }

  it('保留零位小数并过滤未声明字段', () => {
    const input = [{ ...device, metadata: 'x' }]
    expect(parseCatalog(JSON.stringify(input))).toEqual([device])
  })

  it.each([
    [device, device],
    [device, { ...device, id: 'P102' }],
    [{ ...device, id: 'equip-mock-1' }],
    [{ ...device, points: [{ ...point, id: '__proto__' }] }],
    [{ ...device, points: [{ ...point, precision: 7 }] }],
    [{ ...device, points: [{ ...point, signal: 'x'.repeat(20) }] }],
    [{ ...device, points: [{ ...point, signal: 'a\nb' }] }],
  ])('拒绝重复、保留编号和错误字段', (...devices) => {
    expect(() => parseCatalog(JSON.stringify(devices))).toThrow()
  })
})

describe('设备状态', () => {
  it('预设设备共享同一画布尺寸，图形与开关状态均可区分', () => {
    const kinds = Object.keys(MACHINE_NAMES) as (keyof typeof MACHINE_NAMES)[]
    const images = kinds.map(kind => machineImage(kind))
    expect(new Set(images).size).toBe(kinds.length)
    kinds.forEach((kind, index) => {
      const svg = decodeURIComponent(images[index])
      expect(svg).toContain('viewBox="0 0 160 120"')
      expect(svg).not.toContain('undefined')
      expect(machineImage(kind, 0)).not.toBe(images[index])
    })
  })

  it('兼容旧图纸的本地设备链接，保留外部链接和自定义图片', () => {
    const custom = ['https://example.org/assets/coal-mill.svg', 'data:image/svg+xml;base64,AA==']
    const pens = ['/src/assets/coal-mill.svg', './assets/high-pressure-cylinder-D1MHop9w.svg', '/meta2d-vue3/src/assets/thermal-boiler.svg', ...custom].map(image => ({ image }))
    restoreMachineImages(pens)
    expect(pens.map(p => p.image)).toEqual([machineImage('mill'), machineImage('cylinder'), machineImage('boiler'), ...custom])
  })

  it('限制液位范围，按 5% 分档缓存', () => {
    expect(machineImage('tank', -11)).toBe(machineImage('tank', 0))
    expect(machineImage('tank', 110)).toBe(machineImage('tank', 100))
    expect(machineImage('tank', 41)).toBe(machineImage('tank', 40))
    expect(machineImage('tank', 41)).not.toBe(machineImage('tank', 60))
  })
  it('阀门开关及泵的启停状态可区分', () => {
    expect(machineImage('valve', 0)).not.toBe(machineImage('valve', 1))
    expect(machineImage('pump', 1, 1)).not.toBe(machineImage('pump', 1, 2))
    expect(machineImage('pump', 0, 1)).toBe(machineImage('pump', 0, 2))
  })
})

describe('工业模板明暗模式', () => {
  it('背景、测点、自定义颜色及越限恢复色同步切换', () => {
    const pen = { background: '#162b45', textColor: '#ff867d', __normalTextColor: '#6fefe0', alertConfig: { enabled: true, normalColor: '#36dbbe', alertColor: '#ff867d' } }
    const light = industrialPenColors(pen, false)
    expect(light.textColor).toBe('#c82b37')
    expect(light.alertConfig?.alertColor).toBe(light.textColor)
    const theme = diagramTheme({ templateTheme: 'industrial' }, false)
    expect(theme.penColors({ ...pen, name: 'point-combine-1' })).toEqual({ alertConfig: light.alertConfig })
    expect(light.__normalTextColor).toBe('#006d68')
    expect(industrialPenColors({ ...pen, ...light }, true)).toMatchObject(pen)
    expect(industrialPenColors({ textColor: '#abcdef' }, false)).toEqual({})
    expect(industrialColor('#0d1c31', false)).toBe('#f5f8fd')
    expect(industrialColor('#bbccdd', true)).toBe('#bbccdd')
  })
})

describe('图纸背景跟随策略', () => {
  it('默认和旧背景随主题变化，卡片与文字一起调整，不给无色图片补写描边/文字色', () => {
    const theme = diagramTheme({ background: '#FBFBFF' }, true)
    expect(theme.background).toBe('#0B1120')
    expect(theme.penColors({ background: '#E8F3FF', textColor: '#1E293B' })).toMatchObject({ background: '#17253B', textColor: '#F1F5F9' })
    expect(theme.penColors({ name: 'image', image: 'data:image/svg+xml,x' })).toEqual({})
    const pointParent = { name: 'point-combine-abc' }
    expect(theme.penColors({ name: 'rectangle', color: '#F1F5F9', background: '#E8F3FF' }, pointParent)).toMatchObject({ color: '#3B4E6B', background: '#17253B' })
    expect(theme.penColors({ name: 'line', color: '#1E293B' }, pointParent)).toMatchObject({ color: '#3B4E6B', activeColor: '#3B4E6B', hoverColor: '#3B4E6B' })
    expect(theme.penColors({ name: 'circle', background: '#00B42A', color: '#F1F5F9' }, pointParent)).toMatchObject({ color: '#00B42A', activeColor: '#00B42A', hoverColor: '#00B42A' })
    expect(theme.penColors({ name: 'rectangle', color: '#722ED1' }, pointParent)).toEqual({})
    expect(diagramTheme({}, false).background).toBe('#F6F8FC')
  })

  it('工业模板识别深浅配色，固定后不再改写原色', () => {
    const data = { background: '#0D1C31', templateTheme: 'industrial' } as const
    expect(diagramTheme(data, false).background).toBe('#f5f8fd')
    const theme = diagramTheme({ ...data, fixedBackground: true }, false)
    expect(theme.background).toBe(data.background)
    expect(theme.penColors({ textColor: '#EBF4FF' })).toEqual({})
  })

  it.each([{ background: '#123456' }, { background: '#F6F8FC', fixedBackground: true }, { background: '#F6F8FC', bkImage: 'photo.png' }])('保留自定义背景和底图', (data) => {
    const theme = diagramTheme(data, true)
    expect(theme.follows).toBe(false)
    expect(theme.background).toBe(data.background)
    expect(theme.penColors({ textColor: '#1E293B' })).toEqual({})
  })
})

it('识别 BOM、转义引号、同设备多行，报出重复测点行号', () => {
  const csv = `\uFEFF${CSV_HEADER}\r\nP101,水泵,P101.T,"温度,""A""",T,℃,0\r\nP101,水泵,P101.V,速度,V,,`
  expect(parseCatalog(csv)[0].points).toMatchObject([{ name: '温度,"A"', precision: 0 }, { id: 'P101.V' }])
  expect(() => parseCatalog(csv + '\nP101,水泵,P101.V,重复,V,,')).toThrow(expect.objectContaining({ line: 4, message: 'point' }))
})

it('粘贴 TSV 时保留末行空列、带短横线的自定义信号和原始行号', () => {
  const tsv = `\n${CSV_HEADER.replaceAll(',', '\t')}\nP1\t泵\tP1-1\t反馈\t4-20mA\t\t`
  expect(parseCatalog(tsv)[0].points[0]).toMatchObject({ id: 'P1-1', signal: '4-20mA', precision: undefined })
  expect(() => parseCatalog(tsv + '\nP1\t泵\tP1-1-4\t重复\t20mA\t\t')).toThrow(expect.objectContaining({ line: 4 }))
  expect(() => parseCatalog(tsv.replace('P1-1', 'hasPointGroup'))).toThrow(expect.objectContaining({ line: 3 }))
})

it('组合换绑按 ID 去重，只有明确重新关联才更新子标签', () => {
  const pens = {
    group: { id: 'group', children: ['point', 'pump'] },
    point: { id: 'point', dataId: 'P101.T', tags: ['P101', 'P101.T', 'hasPointId', 'keep'], children: ['', '', '', 'value'] },
    value: { id: 'value', parentId: 'point', tags: ['style', 'P101.T__value'] },
    pump: { id: 'pump', sourceKey: 'P101.T', statusKey: 'P101.ST' },
  }
  const targets = collectBindings([pens.group, pens.point], pens)
  expect(dataReferences(pens, []).counts.get('P101.T')).toBe(2)
  expect(planRebind(targets, pens, 'P101', 'P202', false).map(c => c.patch)).toEqual([
    { id: 'point', sourceKey: 'P202.T' },
    { id: 'pump', sourceKey: 'P202.T', statusKey: 'P202.ST' },
  ])
  const changes = planRebind(targets, pens, 'P101', 'P202', true)
  expect(changes[0].patch.tags).toEqual(['P202', 'P202.T', 'hasPointId', 'keep'])
  expect(changes[1].patch.tags).toEqual(['style', 'P202.T__value'])
})

it('一框多测点卡片（按设备 / 按测点）支持白名单校验、亮暗主题、数据引用及批量换绑', async () => {
  if (typeof globalThis.location === 'undefined') {
    Object.defineProperty(globalThis, 'location', { configurable: true, writable: true, value: { href: 'http://localhost/', host: 'localhost', hostname: 'localhost', origin: 'http://localhost', pathname: '/', search: '', hash: '' } })
  }
  const { createPointGroupCard, computePointGroupSize } = await import('../src/graphics/measurementPoint')
  const { parseDiagramFile } = await import('../src/utils/diagramFile')

  expect(computePointGroupSize(4, true)).toMatchObject({ cols: 1, width: 204 })

  const groupPens = createPointGroupCard([
    { pointId: 'P101.T', signalType: 'T', dataId: 'P101.T-T', label: '温度', placeholder: '-- ℃', sourceKey: 'P101.T', unit: '℃' },
    { pointId: 'P101.F', signalType: 'V', dataId: 'P101.F-V', label: '流量', placeholder: '-- m³/h', sourceKey: 'P101.F', unit: 'm³/h' },
  ], { equipId: 'P101', title: '1# 水泵' })

  const pointScopedPens = createPointGroupCard([
    { pointId: 'P101.B1', signalType: 'A', dataId: 'P101.B1-A', label: '加速度', placeholder: '-- m/s²', sourceKey: 'P101.B1.A' },
    { pointId: 'P101.B1', signalType: 'T', dataId: 'P101.B1-T', label: '温度', placeholder: '-- ℃', sourceKey: 'P101.B1.T' },
  ], { equipId: 'P101', pointId: 'P101.B1', title: '前轴承', compact: true })

  // JSON 导入校验通过（按设备 + 按测点卡片）
  const parsed = parseDiagramFile(JSON.stringify({ pens: [...groupPens, ...pointScopedPens] }))
  expect(parsed.pens).toHaveLength(groupPens.length + pointScopedPens.length)

  // 亮暗主题背景和边框映射
  const darkTheme = diagramTheme({}, true)
  expect(darkTheme.penColors(groupPens[1], groupPens[0])).toMatchObject({ background: '#162032', color: '#3B4E6B' })

  // 数据引用跳过容器本身，只列出真实测点行；批量换绑同步容器、按测点标签与测点行
  const penMap = Object.fromEntries([...groupPens, ...pointScopedPens].map(p => [p.id || '', p]))
  const refs = dataReferences(penMap, [])
  expect(refs.rows).toHaveLength(4)
  expect(refs.rows.map(r => r.key)).toEqual(['P101.T', 'P101.F', 'P101.B1.A', 'P101.B1.T'])

  const targets = collectBindings([groupPens[0], pointScopedPens[0]], penMap)
  const changes = planRebind(targets, penMap, 'P101', 'P202', true)
  expect(changes.find(c => c.id === groupPens[0].id)?.patch.tags).toEqual(['P202', 'hasPointGroup'])
  expect(changes.find(c => c.id === pointScopedPens[0].id)?.patch.tags).toEqual(['P202', 'P202.B1', 'hasPointGroup'])
  const row1Change = changes.find(c => c.id === groupPens[6].id)
  expect(row1Change?.patch).toMatchObject({
    sourceKey: 'P202.T',
    dataId: 'P202.T-T',
    tags: ['P202', 'P202.T', 'hasPointId', 'P202.T-T__value'],
  })
})

it('单一信号注册表支持 10 种工业信号与点表自定义信号透传', async () => {
  const { SIGNAL_REGISTRY, SIGNAL_UNIT_MAP, extractSignalKeyFromDataId, findSignalKeyByLabel } = await import('../src/constants/signals')
  expect(SIGNAL_REGISTRY).toHaveLength(10)
  expect(SIGNAL_UNIT_MAP.P).toBe('MPa')
  expect(SIGNAL_UNIT_MAP.F).toBe('m³/h')
  expect(SIGNAL_UNIT_MAP.I).toBe('A')
  expect(extractSignalKeyFromDataId('pt1-P')).toBe('P')
  expect(extractSignalKeyFromDataId('P1-1-FLOW-P', 'P1-1')).toBe('')
  expect(extractSignalKeyFromDataId('PUMP_P')).toBe('')
  expect(findSignalKeyByLabel('压力')).toBe('P')
  expect(findSignalKeyByLabel('Pressure')).toBe('P')

  const csv = [
    CSV_HEADER,
    'P201,循环泵,P201.P,出口压力,p,MPa,2',
    'P201,循环泵,P201.CL,出水余氯,余氯,mg/L,2',
  ].join('\n')
  const devices = parseCatalog(csv)
  expect(devices[0].points).toEqual([
    { id: 'P201.P', name: '出口压力', signal: 'P', unit: 'MPa', precision: 2 },
    { id: 'P201.CL', name: '出水余氯', signal: '余氯', unit: 'mg/L', precision: 2 },
  ])
})
