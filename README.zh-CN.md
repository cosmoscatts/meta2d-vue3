# <img src="./public/logo.svg" width="36" height="36" align="center" alt=""> meta2d-vue3

[![Release](https://img.shields.io/github/v/release/cosmoscatts/meta2d-vue3?color=722ed1)](https://github.com/cosmoscatts/meta2d-vue3/releases/latest)
[![CI](https://github.com/cosmoscatts/meta2d-vue3/actions/workflows/ci.yml/badge.svg)](https://github.com/cosmoscatts/meta2d-vue3/actions/workflows/ci.yml)
[![MIT](https://img.shields.io/badge/license-MIT-28876b)](./LICENSE)
· [English](./README.md) / 简体中文

**基于 Vue 3 的工业组态编辑器与可嵌入式 SCADA 查看器。** 在浏览器里绘制工艺流程、绑定实时测点，点击设备即可在自己的业务系统中打开详情。编辑器支持纯静态部署，无需搭建后端。

**[体验水处理演示](https://cosmoscatts.github.io/meta2d-vue3/?demo=water)** · [打开编辑器](https://cosmoscatts.github.io/meta2d-vue3/) · [浏览 7 套模板](https://cosmoscatts.github.io/meta2d-vue3/?templates) · [接入指南](./docs/integration.md)

[![亮色编辑器中的水处理工艺图，左侧为设备图库，中间为设备、管道和测点卡片，右侧为图纸属性](./docs/editor.zh-CN.png)](https://cosmoscatts.github.io/meta2d-vue3/?demo=water)

**试一次泵故障和数据断流。** 打开[水处理演示](https://cosmoscatts.github.io/meta2d-vue3/?demo=water)，点击 `FT102` 标识下方的提升泵，选择「模拟泵故障」，观察流量归零。再点「模拟断流」，等待 3 秒查看「数据超时」。点击「恢复正常」继续接收读数，或在桌面端点击「编辑副本」修改图纸。

## 选一种使用方式

| 你想做什么                 | 从这里开始                                                                                                                                                                       |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 在浏览器画图并保存到本地   | [打开编辑器](https://cosmoscatts.github.io/meta2d-vue3/)，拖入设备、连接管道，导出可编辑的 JSON 或 PNG、SVG 图片。                                                               |
| 在 Vue 页面中展示实时数据  | [拖动液位滑块](https://cosmoscatts.github.io/meta2d-vue3/?example)，查看 [Embedded.vue](./examples/Embedded.vue) 如何调用 `push()` 和处理点击事件。                              |
| 把编辑器接入自己的业务系统 | [体验 iframe 宿主](https://cosmoscatts.github.io/meta2d-vue3/?example=editor)，查看 [EditorHost.vue](./examples/EditorHost.vue) 如何加载图纸、注入设备清单、异步保存和处理失败。 |

## 本地启动

使用 Node.js 22 系列的 22.14 及以上版本，或 Node.js 24 及以上版本，搭配 pnpm 9。

```bash
git clone https://github.com/cosmoscatts/meta2d-vue3.git
cd meta2d-vue3
pnpm install --frozen-lockfile
pnpm dev
```

打开 [localhost:7777](http://localhost:7777/)。要体验 HTTP 轮询，在另一个终端运行 `node examples/server.mjs`，再打开 [HTTP 接入示例](http://localhost:7777/?example=http)。

| 命令                | 用途                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------- |
| `pnpm build`        | 构建编辑器和演示页。将整个 `dist/` 目录部署到 HTTP 或 HTTPS 静态站点。                                        |
| `pnpm build:viewer` | 构建独立查看器。把 `dist-viewer/` 下的 `viewer.js` 和 `viewer.d.ts` 复制到已有 Vue 3.5 项目，由宿主提供 Vue。 |
| `pnpm check`        | 执行类型检查、代码和样式检查、单元测试及两种构建。                                                            |

## 从点表到实时监控

- **绘制工艺图。** 从 23 种工业图形中选择设备，也可以上传自定义素材。用图层管理图元，将常用组合保存为组件。可从[配电一次图](https://cosmoscatts.github.io/meta2d-vue3/?demo=power)、[压缩空气站](https://cosmoscatts.github.io/meta2d-vue3/?demo=air)或[振动监测](https://cosmoscatts.github.io/meta2d-vue3/?demo=vibration)开始。
- **复用一组泵。** 导入 CSV、TSV 或 JSON 点表，按设备、测点或信号生成卡片。复制整组设备后，将数据源前缀从 `P101` 换成 `P102`，应用前可预览差异，操作后可一步撤销。
- **接入实时数据。** 支持 HTTP 轮询、WebSocket 和 MQTT over WebSocket。流量读数驱动卡片，独立的状态信号控制泵和管道。数据无效或超时时保留最后有效值和已有越限告警。
- **联动业务页面。** 通过 `@equipment-click` 打开设备档案，通过 `@point-click` 查看历史趋势，监听 `@readings` 和 `@alerts` 刷新详情。参见[接口类型](./src/runtime/types/viewer.d.ts)。

[![模拟水处理管道流动、提升泵运转与流量告警的动画示意](./docs/water.svg)](https://cosmoscatts.github.io/meta2d-vue3/?demo=water)

### 接入注意事项

查看器只加载可信图纸。导出的可编辑 JSON 保留测点绑定，移除通信连接配置。重新打开项目后需手动连接。旧图纸可继续读取，新导出使用 `schemaVersion: 1`。报文格式、iframe 通信协议和内网部署见[接入指南](./docs/integration.md)。

## 参与开发

项目基于 [Meta2d.js](https://github.com/le5le-com/meta2d.js)、Vue 3、TypeScript、Vite、Arco Design Vue 和 UnoCSS 构建。

<details>
<summary>查看项目目录</summary>

```text
src/
├── components/
│   ├── canvas/           # 主画布容器、浮动缩放条、右键菜单与全屏实时预览弹窗
│   ├── common/           # 通用基础组件（ColorPicker）
│   ├── layout/           # 顶部栏、底部状态栏与左侧边栏框架
│   ├── modals/           # 模板中心、本地图纸管理与快捷键速查弹窗
│   ├── props/            # 属性面板（图纸 / 多选 / 图元 / 设备 / 测点 / 连线 / 通信）
│   ├── sidebar/          # 图元库、图元管理、设备列表、自定义组件与图层树
│   └── toolbar/          # 模块化工具栏与文件导入导出
├── composables/          # 主题、语言、设备清单和确认框
│   └── editor/           # 编辑器状态、图纸、通信、选区和快捷键
├── constants/            # 默认色值与测点信号定义
├── graphics/             # 图元、设备 SVG 和测点组合
│   └── shapes/           # 各类静态图形
├── locales/              # 中英文词条
├── runtime/              # 独立查看器、报文解析、遥测告警与模拟数据
├── styles/               # CSS 变量、全局样式与 Arco 适配
├── templates/            # 模板注册、共享画布配置及各场景构建函数
├── themes/               # 画布、工业模板和图纸缩略图配色
├── utils/                # 文件、设备清单校验和 Meta2d 工具
└── views/                # 模板库与只读演示
tests/                    # Vitest 单元测试
```

</details>

欢迎[提交问题](https://github.com/cosmoscatts/meta2d-vue3/issues)或 Pull Request。反馈问题时请附上浏览器版本、复现步骤和脱敏后的最小示例。

[MIT](./LICENSE) © 2024-present [cosmoscatts](https://github.com/cosmoscatts) · [第三方素材与许可说明](./THIRD_PARTY_NOTICES.md)
