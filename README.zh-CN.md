# <img src="./public/logo.svg" width="36" height="36" align="center" alt=""> meta2d-vue3

[English](./README.md) | 简体中文

[![CI](https://github.com/cosmoscatts/meta2d-vue3/actions/workflows/ci.yml/badge.svg)](https://github.com/cosmoscatts/meta2d-vue3/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Vue 3](https://img.shields.io/badge/Vue-3.5-42b883.svg)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646cff.svg)](https://vitejs.dev/)

基于 Vue 3 + TypeScript + [Meta2d.js](https://github.com/le5le-com/meta2d.js) 构建的 **2D Web 组态 / 拓扑图可视化编辑器**，提供面向工业监控、数字孪生大屏与自定义组态场景的工程化集成方案。

[免登录演示](https://cosmoscatts.github.io/meta2d-vue3/?demo=water) · [模板库](https://cosmoscatts.github.io/meta2d-vue3/?templates) · [编辑器](https://cosmoscatts.github.io/meta2d-vue3/) · [十分钟数据接入与离线部署](./docs/integration.md)

[![水处理工艺监控动画示意](./docs/water.svg)](https://cosmoscatts.github.io/meta2d-vue3/?demo=water)

打开水处理演示，点击提升泵或测点卡片查看实时详情。依次体验模拟泵故障、暂停数据与恢复，观察管道启停、读数质量和告警。桌面端可编辑副本，手机端提供只读预览。运行 `pnpm dev` 后也可打开[本地模板库](http://localhost:7777/?templates)和 [Vue 滑块示例](http://localhost:7777/?example)。

使用 `pnpm build:viewer` 可单独构建查看器。参考 [Vue 示例](./examples/Embedded.vue) 和 [HTTP 数据源](./examples/server.mjs) 将组态画布嵌入业务页面。查看器只接收可信图纸。编辑器导入 JSON 仅保留支持的静态图形与测点配置，导出的 JSON 不含通信连接配置。重新打开图纸后需手动连接。

---

## 核心特性

- **设备状态与数据联动**
  - 设备测量值与状态可分别绑定，支持停机、运行、故障、维护四态，管道启停及普通图元的颜色、文字规则。
  - 测点支持独立超时设置。无效值或超时保留最后有效读数和越限告警。可编辑图纸保存设计内容。
  - 独立 Viewer 提供设备、测点、图元点击和悬停事件。宿主可结合实时读数与告警展示业务详情。参见[事件与配置说明](./docs/integration.md#6-交互状态联动与数据质量)。

- **开箱即用模板中心与多图纸工作空间**
  - 提供水处理、压缩空气站、振动监测、工业热电、产线流程和 IoT 拓扑六套可编辑模板。支持导入设备与测点清单，配置报文字段、单位和显示精度。
  - 支持本地 **多图纸管理**（新建、切换、重命名、复制、删除、缩略图预览）、未保存状态追踪与防抖 **自动保存**。
- **现代化工作台 UI 与中英文国际化（中 / EN）**
  - 支持左右侧边栏 **拖拽调宽与一键折叠**、画布右下角 **浮动缩放条**、实时 **底部状态栏**（图元计数、已选数、画布坐标、自动保存与通信状态指示灯）及亮/暗主题切换。
  - 支持一键切换 **中/英文界面**（默认跟随浏览器语言），内置跨平台快捷键体系（自动识别 macOS `⌘` / Windows `Ctrl`）及 `?` 快捷键速查面板。
- **图元实时搜索、持久化图库与图层大纲树**
  - 内置流程图、活动图、类图、时序图、故障树（FTA） 等官方 `@meta2d/*` 扩展库，支持关键词即时搜索。
  - 左侧面板集成 **设备图库**（自定义上传持久化）、**我的组件** 与 **图层大纲树**（快速选中、双击定位、显隐切换、锁定解锁与删除）。
- **紧凑型属性面板与多选对齐分布**
  - Figma 风格 2×2 紧凑布局与分段图标按钮，根据选中对象自动切换：图纸属性、通用图元（支持旋转角度与边框线宽）、连线（支持单线线型、起止箭头、文字与流动动画）、设备、测点及 **多选排版面板**（六向对齐、水平/垂直等距分布、等宽等高、批量改色与一键组合）。
- **SCADA 实时通信、阈值告警与预览调试台**
  - 内置 **WebSocket**、**MQTT**、**HTTP 轮询（GET/POST）** 通信配置，统一 `socketFn` 分发兼容自定义测点与 Meta2d 原生数据更新。
  - 测点支持 **高/低限阈值告警规则**，实时数值越限时自动变色告警并在预览大屏顶部浮层展示告警列表。
  - 全屏预览模式提供 **可启停/调频的模拟数据流** 与 **手动 JSON 遥测注入调试台**，无真实后端也能直接调试数据联动。
- **拖放导入与多格式导出**
  - 支持直接拖拽 `.json` 图纸或图片文件到画布自动导入，并支持导出为 **JSON**、**PNG** 与 **SVG**。

---

## 技术栈

- **核心框架**：[Vue 3](https://vuejs.org/)、[TypeScript](https://www.typescriptlang.org/)、[Vite 6](https://vitejs.dev/)
- **2D 渲染引擎**：[@meta2d/core](https://github.com/le5le-com/meta2d.js) 及系列官方图形插件
- **UI 与样式**：[Arco Design Vue](https://arco.design/vue)、[UnoCSS](https://unocss.dev/)、[VueUse](https://vueuse.org/)
- **测试与工程化**：[Vitest](https://vitest.dev/)、`@cosmoscatts/lint-config`、GitHub Actions CI & Pages 自动部署

---

## 目录结构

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

---

## 快速开始

### 环境要求

- Node.js >= 22.14（或 >= 24.0）
- 推荐使用 [pnpm](https://pnpm.io/)

### 安装与启动

```bash
# 克隆仓库
git clone https://github.com/cosmoscatts/meta2d-vue3.git
cd meta2d-vue3

# 安装依赖
pnpm install

# 启动开发服务器（默认端口 7777）
pnpm dev
```

### 构建与检查

```bash
# 单元测试
pnpm test

# TypeScript 类型检查
pnpm typecheck

# 代码规范检查
pnpm lint
pnpm lint:style

# 完整检查，含编辑器和独立查看器构建
pnpm check

# 生产环境构建
pnpm build

# 预览生产构建产物
pnpm preview
```

---

## 参与贡献

欢迎提交 [Issue](https://github.com/cosmoscatts/meta2d-vue3/issues) 或 Pull Request，一起完善工业组态与 Meta2d.js 的 Vue 3 工程化实践。

## 开源协议

[MIT](./LICENSE) © 2024-present [cosmoscatts](https://github.com/cosmoscatts)

参见[第三方素材与许可说明](./THIRD_PARTY_NOTICES.md)。
