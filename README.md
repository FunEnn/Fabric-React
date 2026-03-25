# Fabric React 画布编辑器

基于 React 19、TypeScript 和 Fabric.js v7 实现画布编辑器

使用 Zustand 进行状态同步，以及一个基于命令模式（Command Pattern）实现撤销/重做管理器

## 核心特性
- 支持矩形、圆形、三角形、文字、椭圆、多边形、线段以及图片。
- 内置反色、灰度、老照片、模糊、亮度/对比度调节滤镜
- 自定义命令模式机制，支持从简单创建到复杂的嵌套组修改的高效撤回
- 严格的层级分离。视图层仅负责展示，逻辑由 `CanvasEditor` 外观类调度，下设`ExportManager`、`LayerManager`、`ElementManager` 等专项模块
- 支持完整的 JSON 工程导入与导出。支持导出高清 PNG

## 快速开始
[NodeJS >= 18](https://nodejs.org/) 
[pnpm](https://pnpm.io/)

```bash
# 1. 安装项目依赖
pnpm install

# 2. 启动 Vite 开发服务器
pnpm dev
```

## 技术栈
* 框架：React 19 + TypeScript + Vite
* 渲染引擎：Fabric.js v7.2.0
* 状态管理：Zustand
* 视觉/图标：原生 CSS + `react-icons`