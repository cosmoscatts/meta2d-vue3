# <img src="./public/logo.svg" width="36" height="36" align="center" alt=""> meta2d-vue3

[![Release](https://img.shields.io/github/v/release/cosmoscatts/meta2d-vue3?color=722ed1)](https://github.com/cosmoscatts/meta2d-vue3/releases/latest)
[![CI](https://github.com/cosmoscatts/meta2d-vue3/actions/workflows/ci.yml/badge.svg)](https://github.com/cosmoscatts/meta2d-vue3/actions/workflows/ci.yml)
[![MIT](https://img.shields.io/badge/license-MIT-28876b)](./LICENSE)
· English / [简体中文](./README.zh-CN.md)

**A browser-based SCADA editor and embeddable viewer for Vue 3.** Draw an industrial process, connect live readings and handle equipment clicks in your own app. The editor runs on a static site with no backend required.

**[Try the live demo](https://cosmoscatts.github.io/meta2d-vue3/?demo=water)** · [Open the editor](https://cosmoscatts.github.io/meta2d-vue3/) · [Browse 7 templates](https://cosmoscatts.github.io/meta2d-vue3/?templates) · [Integration guide](./docs/integration.en.md)

[![Water treatment diagram in the dark editor with the equipment library, linked pumps and measurement cards](./docs/editor.en.png)](https://cosmoscatts.github.io/meta2d-vue3/?demo=water)

**Try a pump fault.** In the [water treatment demo](https://cosmoscatts.github.io/meta2d-vue3/?demo=water), click the pump under `FT102`, then select **Pump fault**. Flow drops to zero. Choose **Pause data** and wait three seconds for **Stale**. Select **Restore** to resume updates or **Edit a copy** to change the diagram.

## Use it in your project

| Goal                           | Start here                                                                                                                                                                                       |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Draw and save diagrams locally | [Open the editor](https://cosmoscatts.github.io/meta2d-vue3/). Drag equipment onto the canvas and export editable JSON, PNG or SVG.                                                              |
| Display live data in Vue       | [Move the tank slider](https://cosmoscatts.github.io/meta2d-vue3/?example). See how [Embedded.vue](./examples/Embedded.vue) calls `push()` and handles clicks.                                   |
| Save diagrams to your backend  | [Try the iframe host](https://cosmoscatts.github.io/meta2d-vue3/?example=editor). [EditorHost.vue](./examples/EditorHost.vue) loads a diagram and catalog, handles saves and simulates failures. |

## Run locally

Use Node.js 22.14+ on the 22.x line or Node.js 24+, with pnpm 9.

```bash
git clone https://github.com/cosmoscatts/meta2d-vue3.git
cd meta2d-vue3
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:7777](http://localhost:7777/). To try HTTP polling, run `node examples/server.mjs` in a second terminal and open the [HTTP example](http://localhost:7777/?example=http).

| Command             | Output                                                                                          |
| ------------------- | ----------------------------------------------------------------------------------------------- |
| `pnpm build`        | Static editor and demos in `dist/`. Serve the entire directory over HTTP or HTTPS.              |
| `pnpm build:viewer` | `dist-viewer/viewer.js` and `viewer.d.ts`. Copy both into a Vue 3.5 app. The host supplies Vue. |
| `pnpm check`        | Type checking, linting, unit tests and both builds.                                             |

## From a point list to a live diagram

- **Draw the process.** Choose from 23 industrial symbols or upload your own. Arrange and connect equipment, save reusable selections and manage layers. Try [power distribution](https://cosmoscatts.github.io/meta2d-vue3/?demo=power), [compressed air](https://cosmoscatts.github.io/meta2d-vue3/?demo=air) or [vibration monitoring](https://cosmoscatts.github.io/meta2d-vue3/?demo=vibration).
- **Reuse a pump assembly.** Import a CSV, TSV or JSON catalog. Group readings by device, point or signal. Copy the assembly, preview a prefix change from `P101` to `P102` and undo the whole batch in one step.
- **Connect telemetry.** Map HTTP, WebSocket or MQTT over WebSocket messages. Use a flow reading for the card and a separate status signal for the pump and pipe. Invalid or stale input preserves the last valid value and any active limit alarm.
- **Handle clicks in Vue.** Open a maintenance panel with `@equipment-click` or a trend chart with `@point-click`. Subscribe to `@readings` and `@alerts` for updates. See the [public types](./src/runtime/types/viewer.d.ts).

[![Animated illustration of simulated tank levels, pump flow and valve state](./docs/water.svg)](https://cosmoscatts.github.io/meta2d-vue3/?demo=water)

### Integration notes

Pass only trusted diagrams to the viewer. Editable JSON exports keep measurement bindings and omit connection settings. Reconnect after opening a project. Files without a schema version remain readable. New exports use `schemaVersion: 1`. See the [integration guide](./docs/integration.en.md) for message formats, the iframe protocol and private network deployment.

## Development

Built with [Meta2d.js](https://github.com/le5le-com/meta2d.js), Vue 3, TypeScript, Vite, Arco Design Vue and UnoCSS.

<details>
<summary>Project structure</summary>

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

</details>

[Report an issue](https://github.com/cosmoscatts/meta2d-vue3/issues) with the browser version, reproduction steps and a minimal example with sensitive data removed. Pull requests are welcome.

[MIT](./LICENSE) © 2024-present [cosmoscatts](https://github.com/cosmoscatts) · [Third-party notices](./THIRD_PARTY_NOTICES.md)
