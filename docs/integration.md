# 用十分钟接入第一批测点

示例地址按开发服务器的默认端口 7777 编写。模拟服务只监听本机，生成虚构的水处理数据。浏览器直接请求配置的地址。

## 1. 启动编辑器和数据源

在项目目录执行以下命令。使用 Node 22.14+ 或 24+ 及 pnpm 9。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

另开一个终端运行 `node examples/server.mjs`。访问 [HTTP 接入示例](http://localhost:7777/?example=http)，液位、流量和阀位应每秒刷新。这里已经配置好下文使用的字段映射。用 Ctrl+C 停止服务即可。

## 图纸保存与导入

- 关闭自动保存后，切换、新建或应用模板时可以保存当前修改、放弃修改或取消操作。复制当前草稿会创建副本，原图纸继续保持未保存状态。保存失败时留在当前画布。
- 编辑器导入 JSON 时只接收支持的图形与数据字段。脚本、事件、连接和远程图片不会导入。未知插件图形会导致导入失败。拖入图片或上传设备图标时，单张文件上限为 2 MiB，解码后不超过 1600 万像素。
- 本地图纸可记住通信地址的协议、主机、端口、路径和 MQTT 主题，以及 HTTP 方法和轮询间隔。请勿将密钥放入路径或主题。账号、密码、请求头、请求体、URL 查询参数和 WebSocket 子协议不会随图纸保存。旧版工作区在下次成功保存时更新，旧导出文件需另行检查。手动断开 MQTT 会清空表单账号和密码。
- 重新打开图纸后请补齐连接信息并手动启动。导出的 JSON 保留测点绑定和报文字段映射，移除通信连接配置。分享前仍应核对图中文字、内嵌图片和业务编号。
- 预览复用编辑器的实时消息。模拟运行期间或调试台展开时，预览暂停接收外部消息。

## 2. 从图纸连接 HTTP

1. 打开[水处理演示](http://localhost:7777/?demo=water)，在桌面端点「编辑副本」。点画布空白处，打开右侧「通信配置」。
2. 展开 HTTP，使用 GET 和 `http://127.0.0.1:9797/`，间隔填 `1000` 毫秒。点击「保存并启动」。此时无需配置字段映射。
3. 观察四个时间戳是否递增。`LT101` 驱动原水罐百分比，`FT102` 流量大于 92 时告警，`XV103` 的 1 和 0 分别表示开和关，`LT104` 驱动清水罐。液位图按 5% 一档显示，读数按测点小数位显示。
4. 断开 HTTP 后，可以在实时预览的调试台发送以下数组。保持模拟关闭，以免下一次采样覆盖调试值。

```json
[{ "id": "LT101", "value": 72 }, { "id": "FT102", "value": 95.2 }, { "id": "XV103", "value": 0 }, { "id": "LT104", "value": 48 }]
```

将 `FT102` 改为 82 后，告警应解除。单条对象也可使用，`time` 可选。无效值保留上次读数，已触发的越限告警继续保持。

## 3. 匹配现有接口

访问 `http://127.0.0.1:9797/mapped`，服务返回的结构如下。

```json
{ "data": { "rows": [{ "tag": "LT101", "reading": { "v": 72 } }] } }
```

在「通信配置 → 报文字段映射」将列表路径设为 `data.rows`，编号字段设为 `tag`，数值字段设为 `reading.v`，时间字段留空。将 HTTP 地址换到 `/mapped` 再连接。四项设置都清空即可恢复默认模式。

路径只读取 JSON 自有属性，支持用点分隔层级。列表路径相对整条报文，另外三项相对每条记录。图纸内 HTTP、WebSocket、MQTT 和预览调试台共用一套映射。配置自定义路径后，仅处理匹配的测点和设备。默认模式还会将普通图元更新交给 Meta2d。换成自己的地址时，请检查跨域、HTTPS 和浏览器可用的 MQTT WebSocket 地址。

## 4. 导入设备和测点

在编辑器左侧「设备 → 导入设备与测点」选择 JSON 文件或粘贴下列数组。确认会替换此浏览器的自定义清单，原有图纸仍保留自己的绑定。导入不自动改动图纸。

```json
[{ "id": "P101", "name": "提升泵", "points": [{ "id": "P101.T", "name": "轴承温度", "signal": "T", "unit": "℃", "precision": 1 }] }]
```

- 设备和测点编号在清单内全局唯一，支持字母、数字、下划线、点、短横线、冒号和斜线。文件最多 1 MB，最多 500 台设备，每台最多 500 个测点。
- `signal` 取 `A`、`V`、`D`、`T`，分别对应加速度、速度、位移、温度，省略时默认 `T`。选中对应信号时自动填入测点编号、单位和 0 至 6 位小数。额外信号使用独立的内部编号。
- 拖入设备后选择「提升泵」并勾选温度，或直接拖入测点，在属性里指定数据编号。用 `{"id":"P101.T","value":53.6}` 验证。已有测点可以手动改数据编号，清空后回退到内部标识。
- 给储液罐、泵、风机、电动阀等图库图形填写相同的数据编号，可以让数值同时驱动图形。泵和风机每收到一个正值前进一帧，零值停止。动画仅作示意，无法据此推断真实转速。

## 5. 在 Vue 3.5 中使用独立查看器

直接打开[滑块示例](http://localhost:7777/?example)，源码见 [Embedded.vue](../examples/Embedded.vue)。运行 `pnpm build:viewer` 生成 ES 模块 `dist-viewer/viewer.js` 和类型文件 `viewer.d.ts`。将两者和从编辑器导出的可信图纸 JSON 放在已有 Vue 项目中。模块使用宿主提供的 Vue。父容器需要明确高度。

```vue
<script setup lang="ts">
import { useTemplateRef } from 'vue'

import ScadaViewer from './viewer.js'
import diagram from './water.json'

defineOptions({ name: 'WaterMonitor' })
const viewer = useTemplateRef<InstanceType<typeof ScadaViewer>>('viewer')
function update() {
  viewer.value?.push({ id: 'LT101', value: 76 })
}
</script>

<template>
  <button @click="update">更新原水液位</button>
  <div style="height: 480px">
    <ScadaViewer ref="viewer" :diagram="diagram" />
  </div>
</template>
```

替换 `diagram` 对象会重新加载。`@readings` 在打开图纸、模拟刷新、推送或通信报文命中测点或设备时返回当前读数列表。`push` 用于测点和设备报文，`fit()` 恢复全图，`@alerts` 返回当前告警数组。`simulate` 默认为关闭。图纸已有连接时，请勿再开启模拟。只加载可信图纸，Meta2d 支持自定义脚本和网络请求。生产环境建议由宿主负责鉴权并通过 `push` 传值。

## 内网部署

在有依赖的构建机执行 `pnpm build`，将整个 `dist/` 复制到内网静态站点，包括 `assets/` 和 `meta2d/` 子目录。本机可用 `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist` 检查。使用 HTTP 打开页面，刷新模板页并验证图标、图形、导出和读数。无需前端 CDN，真实接口和图纸中的外部图片仍须内网可达。

内置图形符号取自项目原用的 [Iconfont 图标集](https://at.alicdn.com/t/c/font_4042197_vr5c62twlzh.js)，只保留静态 SVG。SVG 导出使用原有的 [Canvas2SVG](https://assets.le5lecdn.com/2d/canvas2svg.js)，许可信息保留于文件头。分发前请确认图标集及自有设备素材的授权范围。
