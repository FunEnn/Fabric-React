# Fabric-React 画布编辑器 - 开发指南

> **说明**：基于 React 19 + Fabric.js (v7) 搭建的高解耦度画布编辑器应用，采用强限制的 Facade(外观) + Managers 分层拆分架构引擎，使用命令模式实现完美精细的增量 Undo/Redo 保护机制。

## 快速参考

| 属性           | 值                    |
| :------------- | :-------------------- |
| **React**      | React 19.2 + ReactDOM |
| **画布引擎**   | Fabric.js ^7.2.0      |
| **语言**       | TypeScript ~5.9.3     |
| **UI 图标**    | react-icons (md)      |
| **构建工具**   | Vite ^8.0.1           |
| **包管理器**   | pnpm                  |

------

## 目录结构

```text
src/
├── core/
│   ├── editor/                  # 核心重构区 (Facade外观模式与Managers族)
│   │   ├── CanvasEditor.ts      # 大一统对外的 API 立面入口
│   │   ├── ElementManager.ts    # 管理独立元素的增删查改及更新下发
│   │   ├── EventManager.ts      # 交互指令捕获、键盘及画布鼠标事件系统
│   │   ├── ExportManager.ts     # JSON 导入/导出、图片等格式的输出序列化系统
│   │   ├── GroupManager.ts      # 管理元素的组合和反向拆解
│   │   ├── HistorySyncManager.ts# 防抖同步管理器及画布事件对 History 的适配层
│   │   └── LayerManager.ts      # 画布物体前后叠放层级控制器
│   ├── HistoryManager.ts        # 彻底隔离于组件外的独立 Command 命令撤回体系
│   └── utils.ts                 # UUID、下载等纯工具钩子
├── store/
│   └── useEditorStore.ts        # Zustand
├── components/
│   ├── Canvas.tsx           # 画布挂载组件
│   ├── Toolbar.tsx          # 工具栏组件
│   └── PropertyPanel.tsx    # 属性面板组件
├── types/
│   └── index.ts                 # 全局强类型接口约束
└── App.tsx                      # 根路由及顶层视图
```

------

## 核心开发指导方针

### `CanvasEditor` 接入规则 (`src/core/editor/CanvasEditor.ts`)

前端视图**永远不要**直接解构 `canvas.add` 等原底层接口，而是必须通过 `editor.addElement`！ `CanvasEditor` 在底部代理了各种复杂 Manager 接口以实现功能的专一和解耦。

### Undo/Redo 逻辑设计 (`src/core/HistoryManager.ts`)

这不仅是一个状态同步池，更是一个带有防阻塞策略的执行栈：
- **操作原子化打包**：针对复选场景进行了 `MacroCommand` 多元命令重封装机制，杜绝因为误框选而造成命令栈爆炸。
- **防止递归自渲染**：利用内部锁定避免外部恢复画布状态期间导致的连带重绘进入新的撤回栈。

### 开发注意事项

1. 所有工具栏新增的能力（如导出按钮、导入按钮），逻辑实体请务必置入对应的 `核心区Manager` (如 `ExportManager`)。
2. React 内使用 Zustand 中的属性 `editor` 引用对象时，保证在任何回调执行完毕后显式通过 `editor.requestRenderAll()` 或类似防抖触发使画面变更落实生效。
3. 严格受控的数字格式化机制：在扩展属性面板如追加表单输入时，请参照目前 `left` / `angle` 等数字组件的 `onFocus` 一键圈选和防前导 `0` 的处理模式。

------

## 环境配置

### 开发环境要求

- Node.js：>= 18.x（推荐 20.x+）
- 包管理器：pnpm 支持
- 浏览器：Chrome / Edge / Firefox（最新正式版）

### 常用命令

```bash
pnpm install       # 安装依赖 (核心功能如 react-icons 补充)
pnpm run dev       # 启动极速加载（Vite HMR）
pnpm run build     # TypeScript 产物生成与 Vite 构建
pnpm run preview   # 在本地验证 Build 包功能是否完整呈现
```