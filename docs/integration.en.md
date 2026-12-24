# Connect a diagram to your application

[简体中文](./integration.md)

Use the Vue viewer to display a trusted diagram and handle clicks in your app. Use the iframe editor when users need to edit diagrams and save them to your backend.

## Run the examples

Use Node 22.14+ on the 22.x line or Node 24+, with pnpm 9. Run `pnpm install` and `pnpm dev` in the project directory.

- Open the [water treatment demo](http://localhost:7777/?demo=water). Select the lift pump and try a pump fault, a pause and a recovery. The demo sets a three-second timeout.
- Open the [Vue viewer](http://localhost:7777/?example) to drive a reading with a slider.
- Run `node examples/server.mjs` in a second terminal for the [HTTP example](http://localhost:7777/?example=http). The server listens on loopback and generates sample data.
- Open the [editor host](http://localhost:7777/?example=editor) to test document switching and failed saves.

## Use the Vue viewer

Run `pnpm build:viewer`. Copy `dist-viewer/viewer.js`, `dist-viewer/viewer.d.ts` and a trusted exported water diagram named `water.json` next to your Vue component. The module imports Vue from the host. Give the container an explicit height.

```vue
<script setup lang="ts">
import { useTemplateRef } from 'vue'

import ScadaViewer from './viewer.js'
import diagram from './water.json'

defineOptions({ name: 'WaterMonitor' })
const viewer = useTemplateRef<InstanceType<typeof ScadaViewer>>('viewer')
function update() {
  viewer.value?.push([
    { id: 'P102.STATUS', value: 1 },
    { id: 'FT102', value: 95.2 },
  ])
}
</script>

<template>
  <button @click="update">Start pump and raise flow</button>
  <div style="height: 480px">
    <ScadaViewer ref="viewer" :diagram="diagram" />
  </div>
</template>
```

The water diagram raises a high alarm above 92 m³/h. Push 82 to clear it. The optional `time` field supplies the display timestamp. Call `fit()` to show the whole diagram. Replace the `diagram` object to load a new document. Keep `simulate` off when streaming real data.

| Event                            | How to use it                                                                                                                                                        |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `equipment-click`, `point-click` | Open one details panel per click. A grouped card's data row resolves to a point and its bound header resolves to the device.                                         |
| `pen-click`, `pen-hover`         | A click also emits one generic event. Avoid opening the same panel twice. Hover emits on target changes and sends `null` on exit.                                    |
| `readings`, `alerts`             | Use `penId` to distinguish copies. Use `equipmentId` and `pointId` for business lookups. Older files can omit these IDs.                                             |
| `diagram-error`                  | An invalid or future schema leaves the last frame visible. The viewer clears readings and alerts and suspends interaction and updates until a valid diagram arrives. |

See the [component example](../examples/Embedded.vue) and [public types](../src/runtime/types/viewer.d.ts). Editable files use `schemaVersion: 1`. A missing version denotes a legacy file. Meta2d diagrams can contain network and script settings. Only pass trusted diagrams to the viewer. Prefer handling authentication and telemetry in the host.

### Map data and handle stale readings

The sample HTTP endpoint at `http://127.0.0.1:9797/` returns standard readings. For `/mapped`, set the list path to `data.rows`, the ID path to `tag` and the value path to `reading.v`. Leave the time path empty. The list path starts at the message root. Other paths start at each row. The editor uses the same mapping for HTTP, WebSocket, MQTT and preview input.

Use `sourceKey` for measurements and `statusKey` for independent status signals. The pump preset maps 0 to stopped, 1 to running, 2 to fault and 3 to maintenance. For a pipe sharing that signal, start flow only for 1 and stop it by default. Rules run in order and the first match wins.

Set `defaultStaleTimeout` on the diagram or override `staleTimeout` per point in seconds. Zero disables expiry. The timer uses the local arrival time. Check `quality` for `pending`, `good`, `bad` or `stale`. Invalid or stale input preserves the last valid reading and an active limit alarm.

## Import a catalog and copy a pump

Open **Equip → Import devices**. Paste a spreadsheet or upload UTF-8 CSV, TSV or JSON. Review the counts and the first three points before confirming. A failed CSV or TSV check reports the row and keeps the existing catalog. Importing replaces the catalog and leaves existing bindings intact.

```csv
equipmentId,equipmentName,pointId,pointName,signal,unit,precision
P101,Pump 1,P101.T,Bearing temperature,T,℃,1
P101,Pump 1,P101.F,Flow,F,m³/h,2
P102,Pump 2,P102.T,Bearing temperature,T,℃,1
P102,Pump 2,P102.F,Flow,F,m³/h,2
```

The first four fields are required. Keep empty cells for any optional columns present in the header. Repeat the same device name on every row for that ID. Device and point IDs must be unique across the catalog. Generated internal IDs must also be unique. The import dialog accepts up to 1 MiB, 500 devices and 500 points per device.

The JSON equivalent for one point also illustrates the iframe's `catalog` field.

```json
[{ "id": "P101", "name": "Pump 1", "points": [{ "id": "P101.T", "name": "Bearing temperature", "signal": "T", "unit": "℃", "precision": 1 }] }]
```

Built-in signals include acceleration (A), velocity (V), displacement (D), rotational speed (S), temperature (T), pressure (P), flow (F), level (L), current (I) and voltage (U). An omitted signal defaults to T. Custom names can contain hyphens and take up to 16 characters. Precision ranges from 0 to 6.

1. Bind a pump to P101 and select its points. Choose **By Device**, **By Point** or **By Signal** to control grouping.
2. Open **Layers → Data**. Search for P101, locate the card and inspect reference counts or unbound entries. A key outside the catalog may be intentional.
3. Copy the pump, cards and connecting lines. Select the copy and choose **Rebind selection**. Preview a prefix change from P101 to P102. By default this updates measurement and status sources. Legacy points with only an internal ID gain an external key.
4. For a second physical pump, enable **Also relink equipment and points**. Matching business IDs, internal IDs and child and link tags in the selection change together. Titles and positions stay intact. Undo once to revert the batch.
5. Push `[{"id":"P101.T","value":50},{"id":"P102.T","value":78}]` and check both cards. The first point's external key is `P101.T`. Clearing it falls back to the generated `dataId` of `P101.T-T`.

## Embed the editor in an iframe

Load `?embed=1` in the frame. The editor keeps the document and catalog in memory and disables the local project workspace and autosave. [EditorHost.vue](../examples/EditorHost.vue) stores drafts in the parent page's memory. Reloading clears them. Replace the simulated delay with a backend write and acknowledge success only after that write succeeds.

The editor expects a same-origin parent by default. For cross-origin deployment, set `VITE_EDITOR_HOST_ORIGIN=https://mes.example.com` when building the editor. Use an origin without a path or trailing slash. The host must verify `event.origin`, `event.source === frame.contentWindow` and the channel. Target the exact editor origin when posting to the frame.

Every message has `channel: 'meta2d-editor/v1'` and a `type`. Requests use nonempty string values for `documentId` and a unique `requestId`. Replies echo both IDs.

| Type          | Direction     | Payload and handling                                                                                                           |
| ------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `ready`       | Editor → host | No IDs. Send the initial load after this message.                                                                              |
| `load`        | Host → editor | Both IDs, a `diagram` object and an optional `catalog` array. Omit the catalog or send an empty array to clear it.             |
| `load-result` | Editor → host | Both IDs and `ok`. On failure, `error` is `busy`, `invalid` or `cancelled`. Switch the host's active document only on success. |
| `dirty`       | Editor → host | `documentId` and the boolean `dirty`. Check this before removing the frame.                                                    |
| `save`        | Editor → host | Both IDs and the editable `diagram` snapshot without connection settings. Manage the catalog separately.                       |
| `save-result` | Host → editor | Both IDs and a boolean `ok` indicating persistence success or failure.                                                         |

A failed save or 15 seconds without confirmation leaves edits unsaved. The user can retry. Late or mismatched replies are ignored. Edits made during a save remain dirty even after success. When switching documents with unsaved changes, users can save, discard or cancel.

## Deploy on a private network

Run `pnpm build` and serve the entire `dist/` directory over HTTP or HTTPS, including `assets/` and `meta2d/`. Verify that the browser can reach any external images and data endpoints. Use a browser-compatible WebSocket endpoint for MQTT. Editor JSON imports retain supported static content and bindings. Exports omit connection settings. See [third-party notices](../THIRD_PARTY_NOTICES.md).
