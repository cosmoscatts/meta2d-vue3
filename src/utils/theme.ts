const ARCO_COLOR_PALETTES = new Set([
  'red',
  'orangered',
  'orange',
  'gold',
  'yellow',
  'lime',
  'green',
  'cyan',
  'blue',
  'arcoblue',
  'purple',
  'pinkpurple',
  'gray',
  'magenta',
])

export function createPrimaryColor(colorName: string) {
  if (typeof document === 'undefined' || !ARCO_COLOR_PALETTES.has(colorName)) {
    return
  }
  for (let i = 1; i <= 10; i += 1) {
    document.body.style.setProperty(`--primary-${i}`, `var(--${colorName}-${i})`)
  }
}
