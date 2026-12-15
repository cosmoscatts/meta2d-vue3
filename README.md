# meta2d-vue3

English | [简体中文](./README.zh-CN.md)

[![CI](https://github.com/cosmoscatts/meta2d-vue3/actions/workflows/ci.yml/badge.svg)](https://github.com/cosmoscatts/meta2d-vue3/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Vue 3](https://img.shields.io/badge/Vue-3.5-42b883.svg)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646cff.svg)](https://vitejs.dev/)

A Vue 3 + TypeScript **2D SCADA / Web Topology & Diagram Editor** built on top of [Meta2d.js](https://github.com/le5le-com/meta2d.js). Designed as an engineering-ready starter and integration reference for industrial monitoring, digital twin dashboards, and custom visual configuration editors.

🔗 **Live Preview**: https://cosmoscatts.github.io/meta2d-vue3/

---

## Features

- **Out-of-the-Box Templates & Multi-Diagram Workspace**
  - Ships with built-in **SCADA Thermal Monitor**, **Workflow**, and **IoT Edge Telemetry Topology** templates—first-time visitors immediately see animated pipelines and live telemetry points.
  - Local **Multi-Diagram Workspace** (`ProjectModal`) supporting create, switch, inline rename, duplicate, delete, thumbnail preview, dirty tracking, and debounced **Auto-Save**.
- **Modern Resizable Studio UI & Bilingual i18n (EN / 中文)**
  - Drag-resizable & collapsible left/right sidebars, floating **Canvas Zoom Bar**, live **Editor Status Bar** (element count, selection count, cursor coordinates, auto-save & telemetry status indicators), and Light/Dark theme switching.
  - Built-in **English / Chinese UI switching** with browser language auto-detection and OS-aware keyboard shortcuts (`⌘` on macOS / `Ctrl` on Windows/Linux, plus a `?` shortcut cheatsheet modal).
- **Rich Libraries, Search & Layers Outline**
  - Built-in registration for Flow, Activity, Class, Sequence, Fault Tree Analysis (FTA), Form, ECharts, and Le5le Charts libraries (`@meta2d/*`).
  - Sidebar with real-time **Shape Search**, persistent **Equipment Library** (industrial SVG assets + custom uploads), **Custom Components**, and a **Layers Outline Tree** (select, focus, show/hide, lock/unlock, delete).
- **Compact Context-Aware Inspector & Multi-Select Alignment**
  - Figma-inspired compact panels adapting automatically to Canvas, Generic Shape (with rotation, stroke width, segmented typography toggles), Connector Line (with curve type, arrows, text & flow animation), Equipment, Telemetry Point, and **Multi-Select Alignment / Distribution** (`left/center/right/top/middle/bottom`, even spacing, same size, batch styling).
- **Real-Time SCADA Telemetry, Threshold Alerts & Payload Debugger**
  - Built-in **Communication Panel** (`PropsCommunication`) supporting **WebSocket**, **MQTT**, and **HTTP Polling** (GET/POST), persisted with diagram JSON.
  - **Threshold Alert Rules** on telemetry points (`min` / `max` bounds) that automatically highlight breaching values and status indicators in real time.
  - Fullscreen **Live SCADA Preview** with play/stop mock feed, adjustable refresh interval, floating active-alert banner, and an interactive **JSON Payload Debugger**.
- **Drag-and-Drop Import & Multi-Format Export**
  - Drag `.json` diagrams or image files directly onto the canvas to import; export as **JSON**, **PNG**, or **SVG**.

---

## Tech Stack

- **Core**: [Vue 3](https://vuejs.org/), [TypeScript](https://www.typescriptlang.org/), [Vite 6](https://vitejs.dev/)
- **2D Engine**: [@meta2d/core](https://github.com/le5le-com/meta2d.js) and official Meta2d diagram plugins
- **UI & Styling**: [Arco Design Vue](https://arco.design/vue), [UnoCSS](https://unocss.dev/), [VueUse](https://vueuse.org/)
- **Quality & Testing**: [Vitest](https://vitest.dev/), `@antfu/eslint-config`, GitHub Actions CI & Pages deployment

---

## Project Structure

```text
src/
├── assets/               # Industrial equipment SVG assets
├── components/
│   ├── canvas/           # Main canvas view, zoom bar, context menu & runtime preview modal
│   ├── common/           # Shared UI components (ColorPicker)
│   ├── layout/           # AppHeader, AppFooter & EditorSidebar shell
│   ├── modals/           # Template gallery, local projects manager & shortcuts modal
│   ├── props/            # Context-aware inspectors (File, Multi, Pen, Equip, Point, Line, Communication)
│   ├── sidebar/          # GraphicsPanel, GraphicsFilter, EquipList, UserComponents & LayersPanel
│   └── toolbar/          # Modular canvas toolbar controls & file I/O
├── composables/
│   ├── i18n.ts           # Lightweight reactive ZH/EN localization
│   └── meta2d/           # Stateful composables (projects, telemetry, communication, shortcuts, selection, etc.)
├── constants/
│   ├── graphics/         # Built-in shape, equipment, and diagram definitions
│   ├── mockEquip.ts      # Built-in demo equipment & point options
│   ├── options.ts        # Theme-aware canvas default options
│   └── templates.ts      # Built-in SCADA, flowchart, and IoT topology templates
└── utils/
    └── meta2d/           # Pure Meta2d helpers (plugins, drag/shape creation, point layout & connections)
tests/                    # Vitest unit tests
```

---

## Getting Started

### Prerequisites

- Node.js >= 22.14 (or >= 24.0)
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
# Unit tests
pnpm test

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
