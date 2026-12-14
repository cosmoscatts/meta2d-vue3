# meta2d-vue3

[English](./README.md) | 简体中文

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Vue 3](https://img.shields.io/badge/Vue-3.5-42b883.svg)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646cff.svg)](https://vitejs.dev/)

基于 Vue 3 + TypeScript + [Meta2d.js](https://github.com/le5le-com/meta2d.js) 构建的 **2D Web 组态 / 拓扑图可视化编辑器**，提供面向工业监控、数字孪生大屏与自定义组态场景的工程化集成方案。

🔗 **在线预览**：https://cosmoscatts.github.io/meta2d-vue3/

---

## 核心特性

- **丰富的图形库与工业设备图库**
  - 内置注册流程图、活动图、类图、时序图、故障树（FTA）、表单、ECharts 与 Le5le Charts 等官方 `@meta2d/*` 扩展库。
  - 左侧面板支持 **基本图元**（含筛选搜索）、**设备图库**（工业 SVG 设备资源）与 **我的组件**（支持将选中画布内容一键“另存为组件”并持久化到本地）。
- **完整的 2D 画布编辑能力**
  - 模块化工具栏：撤销/重做、文本、钢笔（贝塞尔曲线）、铅笔（自由绘制）、连线与线型切换、起止箭头、锚点模式、鹰眼小地图、放大镜、自动排版、缩放复位/居中自适应与实时预览模式。
  - 完整右键菜单：置顶/置底/上下图层、图元与整图锁定/解锁、组合/取消组合、剪切/复制/粘贴与删除。
- **上下文感知的属性配置面板**
  - 根据当前选中状态自动切换对应属性面板：图纸属性、通用图元、工业设备（支持自动批量生成测点）、测点属性与连线属性。
- **多格式导入导出与本地持久化**
  - 支持图纸本地缓存保存、新建/导入/导出 JSON 图纸数据、本地图片上传插入，以及导出为 **PNG** 和 **SVG**。
- **实时数据通信与数据源绑定**
  - 画布属性面板内置 **通信配置**（`PropsCommunication`），支持可视化配置并启停 **WebSocket**、**MQTT** 与 **HTTP 轮询（GET/POST）**，配置随图纸 JSON 一同持久化。
  - 统一 `socketFn` 消息分发（`useMeta2dCommunication`），自动兼容自定义测点更新（`setPointData`）与 Meta2d 原生数据绑定（`setValue` / `setDatas`），并支持亮色/暗色主题切换。

---

## 技术栈

- **核心框架**：[Vue 3](https://vuejs.org/)、[TypeScript](https://www.typescriptlang.org/)、[Vite 6](https://vitejs.dev/)
- **2D 渲染引擎**：[@meta2d/core](https://github.com/le5le-com/meta2d.js) 及系列官方图形插件
- **UI 与样式**：[Arco Design Vue](https://arco.design/vue)、[UnoCSS](https://unocss.dev/)、[VueUse](https://vueuse.org/)
- **工程化工具**：`unplugin-auto-import`、`unplugin-vue-components`、`unplugin-icons`、`@antfu/eslint-config`

---

## 目录结构

```text
src/
├── assets/               # 工业设备 SVG 图标资源
├── components/
│   ├── graphics/         # 图元筛选与过滤组件
│   ├── props/            # 属性配置面板（图纸 / 图元 / 设备 / 测点 / 连线）
│   ├── toolbar/          # 模块化画布工具栏与文件导入导出
│   ├── ContextMenu.vue   # 画布与图元右键菜单
│   ├── SideBar.vue       # 基本图元、设备图库与自定义组件面板
│   ├── View.vue          # Meta2d 主画布容器
│   └── Preview.vue       # 只读预览模式
├── composables/
│   └── meta2d/           # Meta2d 核心逻辑复用（注册、选中、拖拽、MQTT、缩放等）
└── const/
    └── graphics/         # 内置图元、设备与各类图形定义
```

---

## 快速开始

### 环境要求

- Node.js >= 18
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
