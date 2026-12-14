# meta2d-vue3

English | [简体中文](./README.zh-CN.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Vue 3](https://img.shields.io/badge/Vue-3.5-42b883.svg)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646cff.svg)](https://vitejs.dev/)

A Vue 3 + TypeScript **2D SCADA / Web Topology & Diagram Editor** built on top of [Meta2d.js](https://github.com/le5le-com/meta2d.js). Designed as an engineering-ready starter and integration reference for industrial monitoring, digital twin dashboards, and custom visual configuration editors.

🔗 **Live Preview**: https://cosmoscatts.github.io/meta2d-vue3/

---

## Features

- **Rich Diagram & Equipment Libraries**
  - Built-in registration for Flow, Activity, Class, Sequence, Fault Tree Analysis (FTA), Form, ECharts, and Le5le Charts libraries (`@meta2d/*`).
  - Categorized sidebar with **Basic Shapes** (with search/filter), **Equipment Library** (industrial SVG assets), and **Custom User Components** ("Save as Component" to `localStorage`).
- **Full-Featured 2D Canvas Editor**
  - Complete toolbar: Undo/Redo, Text, Pen (Bezier), Freehand Pencil, Connectors & Line Styles, Start/End Arrows, Anchor Mode, Mini-Map, Magnifier, Auto-Layout, Zoom/Fit View, and Live Preview Mode.
  - Context menu with Z-index layering, Node/Canvas Locking, Grouping/Ungrouping, and Cut/Copy/Paste.
- **Context-Aware Property Inspector**
  - Dedicated property panels that automatically adapt to the current selection: Canvas/File, Generic Pen, Industrial Equipment (with batch measurement-point generation), Data Point, and Connector Line.
- **Import, Export & Persistence**
  - Save/restore diagrams locally, import/export standard Meta2d JSON files, upload custom images onto the canvas, and export diagrams as **PNG** or **SVG**.
- **Real-Time Telemetry & Data Source Binding**
  - Built-in **Communication Panel** (`PropsCommunication`) supporting **WebSocket**, **MQTT**, and **HTTP Polling** (GET/POST) directly from the canvas inspector, persisted with diagram JSON.
  - Unified `socketFn` dispatcher (`useMeta2dCommunication`) that automatically updates both custom measurement points (`setPointData`) and native Meta2d bindings (`setValue` / `setDatas`), plus Light/Dark theme switching.

---

## Tech Stack

- **Core**: [Vue 3](https://vuejs.org/), [TypeScript](https://www.typescriptlang.org/), [Vite 6](https://vitejs.dev/)
- **2D Engine**: [@meta2d/core](https://github.com/le5le-com/meta2d.js) and official Meta2d diagram plugins
- **UI & Styling**: [Arco Design Vue](https://arco.design/vue), [UnoCSS](https://unocss.dev/), [VueUse](https://vueuse.org/)
- **Tooling**: `unplugin-auto-import`, `unplugin-vue-components`, `unplugin-icons`, `@antfu/eslint-config`

---

## Project Structure

```text
src/
├── assets/               # Industrial equipment SVG assets
├── components/
│   ├── graphics/         # Graphics filtering & search
│   ├── props/            # Context-aware property panels (File, Pen, Equip, Point, Line)
│   ├── toolbar/          # Modular canvas toolbar controls & file I/O
│   ├── ContextMenu.vue   # Canvas & node right-click actions
│   ├── SideBar.vue       # Shapes, equipment library, and user components
│   ├── View.vue          # Main Meta2d canvas container
│   └── Preview.vue       # Fullscreen / read-only preview mode
├── composables/
│   └── meta2d/           # Modular Meta2d composables (register, selection, drag, mqtt, scale, etc.)
└── const/
    └── graphics/         # Built-in shape, equipment, and diagram definitions
```

---

## Getting Started

### Prerequisites

- Node.js >= 18
- [pnpm](https://pnpm.io/) (recommended)

### Installation & Development

```bash
# Clone the repository
git clone https://github.com/cosmoscatts/meta2d-vue3.git
cd meta2d-vue3

# Install dependencies
pnpm install

# Start the development server (default port: 7777)
pnpm dev
```

### Build & Quality Checks

```bash
# Type check
pnpm typecheck

# Lint
pnpm lint

# Production build
pnpm build

# Preview production build
pnpm preview
```

---

## Contributing

Issues and Pull Requests are welcome! Feel free to open an [issue](https://github.com/cosmoscatts/meta2d-vue3/issues) to report bugs, request features, or share industrial SCADA / Meta2d.js integration use cases.

## License

[MIT](./LICENSE) © 2024-present [cosmoscatts](https://github.com/cosmoscatts)
