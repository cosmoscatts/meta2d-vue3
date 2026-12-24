// 本项目绘制的图形库与连线预览。沿用已有 symbol 编号，所有坐标均为 24 × 24。
(() => {
  const box = 'M3 4H21V20H3Z'
  const circle = 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0'
  const andGate = 'M12 2v3M5 18v-6a7 7 0 0 1 14 0v6ZM8 18v4m8-4v4'
  const orGate = 'M12 2v3Q4 9 4 19Q12 15 20 19Q20 9 12 5M8 18v4m8-4v4'
  const paths = {
    'rect': box,
    'rectangle': 'M7 4h10q4 0 4 4v8q0 4-4 4H7q-4 0-4-4V8q0-4 4-4Z',
    'circle': circle,
    'triangle': 'M12 3 22 20H2Z',
    'diamond': 'M12 2 22 12 12 22 2 12Z',
    'pentagon': 'M12 2 22 10 18 21H6L2 10Z',
    'hexagon': 'M7 4h10l5 8-5 8H7l-5-8Z',
    'pentagram': 'M12 2l3 7h7l-5.5 5 2 7-6.5-4-6.5 4 2-7L2 9h7Z',
    'cube': 'M12 2 21 7V17L12 22 3 17V7ZM3 7l9 5 9-5M12 12v10',
    'people': 'M15 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0M12 8v7l-6 7m6-7 6 7M4 11h16',
    'cloud': 'M6 19a4.5 4.5 0 0 1 0-9 6 6 0 0 1 12 0 4.5 4.5 0 0 1 0 9Z',
    'file': 'M5 2h9l5 5v15H5ZM14 2v6h5M8 12h8m-8 4h6',
    'db': 'M4 6C4 1 20 1 20 6S4 11 4 6v12c0 5 16 5 16 0V6M4 12c0 5 16 5 16 0',
    'arrow-left': 'M2 12l9-9v5h11v8H11v5Z',
    'arrow-right': 'M22 12 13 3v5H2v8h11v5Z',
    'twoway-arrow': 'M2 12l6-7v4h8V5l6 7-6 7v-4H8v4Z',
    'action': 'M8 5h8a7 7 0 0 1 0 14H8A7 7 0 0 1 8 5Z',
    'fork': 'M2 10h20v4H2Z',
    'fork-v': 'M10 2h4v20h-4Z',
    'swimlane-h': box + 'M7 4v16M7 12h14',
    'swimlane-v': box + 'M3 8h18M12 8v12',
    'inital': 'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
    'final': circle + 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
    'ANDmen': andGate,
    'ORmen': orGate,
    'youxianANDmen': andGate + 'M5 15h14',
    'yihuomen': orGate + 'M5 21q7-4 14 0',
    'biaojuemen': andGate + 'M10 11h4m-2-2v4',
    'jinzhimen': 'M12 2v4l7 4v6l-7 4-7-4v-6l7-4M12 20v2M19 13h3',
    'jibenshijian': 'M12 2v5a7 7 0 1 1-.1 0',
    'kaiguanshijian': 'M12 2v5l9 7v6H3v-6l9-7',
    'shijian': 'M12 2v5M3 7h18v13H3Z',
    'tiaojianshijian': 'M12 2v6a9 6 0 1 1-.1 0',
    'weizhankaishijian': 'M12 2v4l9 7-9 8-9-8 9-7',
    'zhuanyifuhao': 'M12 2v4l9 14H3l9-14',
    'flow-data': 'M6 5h16l-4 14H2Z',
    'flow-ready': 'M6 5h12l4 7-4 7H6l-4-7Z',
    'flow-start': 'M8 6h8a6 6 0 0 1 0 12H8A6 6 0 0 1 8 6Z',
    'flow-subprocess': box + 'M7 4v16M17 4v16',
    'flow-comment': 'M18 3H6v18h12M6 12h14',
    'flow-document': 'M3 4h18v14c-6-5-12 6-18 1Z',
    'flow-manually': 'M3 8l18-5v17H3Z',
    'flow-display': 'M7 5h10q9 7 0 14H7l-5-7Z',
    'flow-parallel': 'M2 6h20M2 18h20',
    'flow-queue': circle + 'M12 21h10',
    'extern-storage': 'M6 5H21q-6 7 0 14H6Q0 12 6 5Z',
    'internal-storage': box + 'M3 8h18M7 4v16',
    'class': box + 'M3 9h18M3 15h18',
    'simple-class': box + 'M3 10h18',
    'lifeline': 'M5 3h14v6H5ZM12 9v3m0 3v2m0 3v2',
    'focus': 'M9 3h6v18H9Z',
    'msg': 'M2 12h20l-6-5m6 5-6 5',
    'zhuti': 'M3 6h12v12H3ZM15 12h6',
    'zizhuti': 'M3 4v12h18M9 12h9',
    'curve2': 'M2 19C3 2 21 22 22 5',
    'polyline': 'M2 19h10V5h10',
    'line': 'M2 12h20',
    'mind': 'M2 18C17 18 6 6 22 6',
  }
  const symbols = []
  function symbol(id, body) {
    symbols.push(`<symbol id="l-${id}" viewBox="0 0 24 24"><g stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" fill="none">${body}</g></symbol>`)
  }
  for (const [id, path] of Object.entries(paths)) {
    const solid = ['fork', 'fork-v', 'inital'].includes(id)
    symbol(id, `<path d="${path}" fill="${solid ? 'currentColor' : 'none'}"/>`)
  }
  const ends = {
    triangle: 'M22 12 14 7v10Z',
    diamond: 'M22 12l-5-4-5 4 5 4Z',
    circle: 'M22 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    lineDown: 'M22 12l-6 5',
    lineUp: 'M22 12l-6-5',
    line: 'M16 7l6 5-6 5',
  }
  for (const [name, path] of Object.entries(ends)) {
    const x = name === 'diamond' ? 12 : name.startsWith('line') ? 22 : 14
    for (const direction of ['from', 'to']) {
      const transform = direction === 'from' ? 'translate(24 0) scale(-1 1)' : ''
      for (const solid of x === 22 ? [false] : [true, false]) {
        symbol(direction + '-' + name + (solid ? 'Solid' : ''), `<g transform="${transform}"><path d="M2 12H${x}"/><path d="${path}" fill="${solid ? 'currentColor' : 'none'}"/></g>`)
      }
    }
  }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('aria-hidden', 'true')
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'
  svg.innerHTML = symbols.join('')
  document.body.appendChild(svg)
})()
