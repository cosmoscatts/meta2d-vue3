# <img src="./public/logo.svg" width="36" height="36" align="center" alt=""> meta2d-vue3

English | [简体中文](./README.zh-CN.md)

[![CI](https://github.com/cosmoscatts/meta2d-vue3/actions/workflows/ci.yml/badge.svg)](https://github.com/cosmoscatts/meta2d-vue3/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Vue 3](https://img.shields.io/badge/Vue-3.5-42b883.svg)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646cff.svg)](https://vitejs.dev/)

A Vue 3 + TypeScript **2D SCADA / Web Topology & Diagram Editor** built on top of [Meta2d.js](https://github.com/le5le-com/meta2d.js). Draw industrial processes, bind live measurements and embed a standalone Vue viewer in an existing application.

[Live demo](https://cosmoscatts.github.io/meta2d-vue3/?demo=water) · [Gallery](https://cosmoscatts.github.io/meta2d-vue3/?templates) · [Editor](https://cosmoscatts.github.io/meta2d-vue3/) · [Integration and offline setup (中文)](./docs/integration.md)

[![Water treatment simulation illustration](./docs/water.svg)](https://cosmoscatts.github.io/meta2d-vue3/?demo=water)

Select a pump or a measurement card in the water demo. Simulate a pump fault, pause updates for three seconds and restore the feed to see the difference between a fault and stale data. Edit a copy on desktop or view the read-only demo on mobile. After `pnpm dev`, open the [local gallery](http://localhost:7777/?templates) or the [Vue slider example](http://localhost:7777/?example).

Use `pnpm build:viewer` to create a standalone ES module that imports Vue from the host app. See the [Vue example](./examples/Embedded.vue). Run `node examples/server.mjs` in another terminal to test [HTTP polling with nested fields](http://localhost:7777/?example=http). Serve the full `dist/` directory over HTTP for offline use. Pass only trusted diagrams to the embedded viewer. The editor imports supported static shapes and measurement settings. JSON exports omit connection settings.

---

## Viewer interactions and live data

- Subscribe to `@equipment-click` or `@point-click` to open your own details panel. `@pen-click` also fires once for the same target. `@pen-hover` receives the resolved target or `null` on exit. Use `penId` to distinguish copies and `equipmentId` to join related readings. See the [public types](./src/runtime/types/viewer.d.ts).
- Keep `sourceKey` for process values such as `FT102` and set `statusKey` to a separate signal such as `P102.STATUS`. The default status codes are 0 stopped, 1 running, 2 fault and 3 maintenance. A line bound to the same key should use an equality rule for 1. Only the first matching rule applies.
- `@readings` reports `pending`, `good`, `bad` or `stale` for each point. Set `defaultStaleTimeout` in seconds on a diagram or override `staleTimeout` per point. Zero disables expiry. Missing or invalid updates preserve the last valid reading and any active limit alarm.
- JSON exports use `schemaVersion: 1`. Files without a version remain supported. Listen to `@diagram-error` for unsupported versions. The editor omits runtime overrides from editable snapshots.

## Features

- **Out-of-the-Box Templates & Multi-Diagram Workspace**
  - Six editable templates cover water treatment, compressed air, vibration, thermal power, workflows and IoT topology. Import a device catalog and configure message paths, units and precision.
  - Local **Multi-Diagram Workspace** (`ProjectModal`) supporting create, switch, inline rename, duplicate, delete, thumbnail preview, dirty tracking, and debounced **Auto-Save**.
- **Modern Resizable Studio UI & Bilingual i18n (EN / 中文)**
  - Drag-resizable & collapsible left/right sidebars, floating **Canvas Zoom Bar**, live **Editor Status Bar** (element count, selection count, cursor coordinates, auto-save & telemetry status indicators), and Light/Dark theme switching.
  - Built-in **English / Chinese UI switching** with browser language auto-detection and OS-aware keyboard shortcuts (`⌘` on macOS / `Ctrl` on Windows/Linux, plus a `?` shortcut cheatsheet modal).
- **Rich Libraries, Search & Layers Outline**
  - Built-in registration for Flow, Activity, Class, Sequence, and Fault Tree Analysis (FTA) libraries (`@meta2d/*`).
  - Sidebar with real-time **Shape Search**, persistent **Equipment Library** (industrial SVG assets + custom uploads), **Custom Components**, and a **Layers Outline Tree** (select, focus, show/hide, lock/unlock, delete).
- **Compact Context-Aware Inspector & Multi-Select Alignment**
  - Figma-inspired compact panels adapting automatically to Canvas, Generic Shape (with rotation, stroke width, segmented typography toggles), Connector Line (with curve type, arrows, text & flow animation), Equipment, Telemetry Point, and **Multi-Select Alignment / Distribution** (`left/center/right/top/middle/bottom`, even spacing, same size, batch styling).
- **Real-Time SCADA Telemetry, Threshold Alerts & Payload Debugger**
  - Built-in **Communication Panel** (`PropsCommunication`) supporting **WebSocket**, **MQTT**, and **HTTP Polling** (GET/POST), with manual reconnection after reopening a local project.
  - **Threshold Alert Rules** on telemetry points (`min` / `max` bounds) that automatically highlight breaching values and status indicators in real time.
  - Fullscreen **Live SCADA Preview** with play/stop mock feed, adjustable refresh interval, floating active-alert banner, and an interactive **JSON Payload Debugger**.
- **Drag-and-Drop Import & Multi-Format Export**
  - Drag `.json` diagrams or image files directly onto the canvas to import; export as **JSON**, **PNG**, or **SVG**.

---

## Tech Stack

- **Core**: [Vue 3](https://vuejs.org/), [TypeScript](https://www.typescriptlang.org/), [Vite 6](https://vitejs.dev/)
- **2D Engine**: [@meta2d/core](https://github.com/le5le-com/meta2d.js) and official Meta2d diagram plugins
- **UI & Styling**: [Arco Design Vue](https://arco.design/vue), [UnoCSS](https://unocss.dev/), [VueUse](https://vueuse.org/)
- **Quality & Testing**: [Vitest](https://vitest.dev/), `@cosmoscatts/lint-config`, GitHub Actions CI & Pages deployment

---

## Project Structure

```text
src/
├── components/
│   ├── canvas/           # Main canvas view, zoom bar, context menu & runtime preview modal
│   ├── common/           # Shared UI components (ColorPicker)
│   ├── layout/           # AppHeader, AppFooter & EditorSidebar shell
│   ├── modals/           # Template gallery, local projects manager & shortcuts modal
│   ├── props/            # Context-aware inspectors (File, Multi, Pen, Equip, Point, Line, Communication)
│   ├── sidebar/          # GraphicsPanel, GraphicsFilter, EquipList, UserComponents & LayersPanel
│   └── toolbar/          # Modular canvas toolbar controls & file I/O
├── composables/          # Theme, locale, device catalog and confirmation dialogs
│   └── editor/           # Editor state, projects, connections, selection and shortcuts
├── constants/            # Default colors and signal definitions
├── graphics/             # Equipment SVGs and grouped sensors
│   └── shapes/           # Static shape definitions
├── locales/              # Chinese and English messages
├── runtime/              # Standalone viewer, dispatch, telemetry, alerts and simulation
├── styles/               # CSS variables, global styles and Arco overrides
├── templates/            # Template registry, shared canvas defaults and builders
├── themes/               # Canvas, industrial template and thumbnail palettes
├── utils/                # File utilities, catalog validation and Meta2d helpers
└── views/                # Template gallery and read-only demos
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
pnpm lint:style

# Full checks including editor and viewer builds
pnpm check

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

See [third-party assets and notices](./THIRD_PARTY_NOTICES.md).
