# meta2d-vue3

[English](./README.md) | 简体中文

[![CI](https://github.com/cosmoscatts/meta2d-vue3/actions/workflows/ci.yml/badge.svg)](https://github.com/cosmoscatts/meta2d-vue3/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Vue 3](https://img.shields.io/badge/Vue-3.5-42b883.svg)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646cff.svg)](https://vitejs.dev/)

基于 Vue 3 + TypeScript + [Meta2d.js](https://github.com/le5le-com/meta2d.js) 构建的 **2D Web 组态 / 拓扑图可视化编辑器**，提供面向工业监控、数字孪生大屏与自定义组态场景的工程化集成方案。

🔗 **在线预览**：https://cosmoscatts.github.io/meta2d-vue3/

---

## 核心特性

- **开箱即用模板中心与多图纸工作空间**
  - 内置 **工业热电 SCADA 监控**、**智能产线流程图**、**IoT 边缘采集拓扑** 三套示例模板，首次打开即展示带管道流动画与实时测点的工业组态大屏。
  - 支持本地 **多图纸管理**（新建、切换、重命名、复制、删除、缩略图预览）、未保存状态追踪与防抖 **自动保存**。
- **现代化工作台 UI 与中英文国际化（中 / EN）**
  - 支持左右侧边栏 **拖拽调宽与一键折叠**、画布右下角 **浮动缩放条**、实时 **底部状态栏**（图元计数、已选数、画布坐标、自动保存与通信状态指示灯）及亮/暗主题切换。
  - 支持一键切换 **中/英文界面**（默认跟随浏览器语言），内置跨平台快捷键体系（自动识别 macOS `⌘` / Windows `Ctrl`）及 `?` 快捷键速查面板。
- **图元实时搜索、持久化图库与图层大纲树**
  - 内置流程图、活动图、类图、时序图、故障树（FTA）、表单、ECharts 与 Le5le Charts 等官方 `@meta2d/*` 扩展库，支持关键词即时搜索。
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
- **测试与工程化**：[Vitest](https://vitest.dev/)、`@antfu/eslint-config`、GitHub Actions CI & Pages 自动部署

---

## 目录结构

```text
src/
├── assets/               # 工业设备 SVG 图标资源
├── components/
│   ├── canvas/           # 主画布容器、浮动缩放条、右键菜单与全屏实时预览弹窗
│   ├── common/           # 通用基础组件（ColorPicker）
│   ├── layout/           # 顶部栏、底部状态栏与左侧边栏框架
│   ├── modals/           # 模板中心、本地图纸管理与快捷键速查弹窗
│   ├── props/            # 属性面板（图纸 / 多选 / 图元 / 设备 / 测点 / 连线 / 通信）
│   ├── sidebar/          # 图元库、图元管理、设备列表、自定义组件与图层树
│   └── toolbar/          # 模块化工具栏与文件导入导出
├── composables/
│   ├── i18n.ts           # 轻量级响应式双语国际化
│   └── meta2d/           # 响应式核心 composables（多图纸、遥测告警、通信、快捷键、选区等）
├── constants/
│   ├── graphics/         # 内置图元、设备与各类图形定义
│   ├── mockEquip.ts      # 演示用设备与测点选项数据
│   ├── options.ts        # 亮/暗主题默认画布配置
│   └── templates.ts      # 内置工业 SCADA、流程图与 IoT 拓扑模板
└── utils/
    └── meta2d/           # 纯工具函数（插件注册、拖拽/图元置入、测点布局与锚点连线）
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
