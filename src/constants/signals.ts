export interface SignalInfo {
  nameText: string
  valueText: string
}

export const SIGNAL_INFO_MAP: Record<string, SignalInfo> = {
  A: {
    nameText: '加速度',
    valueText: '测点值（m/s²）',
  },
  V: {
    nameText: '速度',
    valueText: '测点值（m/s）',
  },
  D: {
    nameText: '位移',
    valueText: '测点值（m）',
  },
  T: {
    nameText: '温度',
    valueText: '测点值（℃）',
  },
}

export const SIGNAL_OPTIONS = Object.entries(SIGNAL_INFO_MAP).map(([value, info]) => ({
  value,
  label: info.nameText,
}))
