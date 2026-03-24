# Fabric-React 画布编辑器 - 开发指南

> **说明**：基于 React 19 + Fabric.js 的画布编辑器应用，采用 Core/View 双层架构，使用命令模式实现 Undo/Redo，Zustand 管理全局状态。

## 快速参考

| 属性           | 值                    |
| :------------- | :-------------------- |
| **React**      | React 19.2 + ReactDOM |
| **画布引擎**   | Fabric.js ^7.2.0      |
| **语言**       | TypeScript ~5.9.3     |
| **构建工具**   | Vite ^8.0.1           |
| **包管理器**   | pnpm                  |

------

## 目录结构

```
src/
├── core/
│   ├── CanvasEditor.ts      # 编辑器核心类，封装 fabric.Canvas
│   ├── HistoryManager.ts    # Undo/Redo 命令栈管理器
│   └── utils.ts             # UUID 生成等工具函数
├── store/
│   └── useEditorStore.ts    # Zustand 全局状态 Store
├── components/
│   ├── Canvas.tsx           # 画布挂载组件
│   ├── Toolbar.tsx          # 工具栏组件
│   └── PropertyPanel.tsx    # 属性面板组件
├── types/
│   └── index.ts             # 全局 TS 类型定义
├── main.tsx                 # 应用入口
└── App.tsx                  # 根组件
```

------

## 核心模块

### `CanvasEditor` (`src/core/CanvasEditor.ts`)

编辑器核心类，封装 `fabric.Canvas` 实例，提供统一的画布操作 API：

- **UUID 标识**：每个元素创建时注入唯一 `id`，所有操作基于此寻址
- **元素 CRUD**：`addElement()` / `removeElement(id)` / `updateElement(id, props)`
- **层级管理**：`bringForward` / `sendBackward` / `bringToFront` / `sendToBack`
- **组合/解组**：多选后 Group 合并散件，Ungroup 反向拆解回原坐标
- **入口文件**：`src/core/CanvasEditor.ts`

> ⚠️ **核心原则**：React 组件**不直接操作** `fabric.Canvas`，所有画布操作统一走 `CanvasEditor` 的方法。

### `HistoryManager` (`src/core/HistoryManager.ts`)

基于命令模式的 Undo/Redo 管理器：

| 方法/属性          | 说明                   | 参数             | 返回值    |
| :----------------- | :--------------------- | :--------------- | :-------- |
| `undo()`           | 撤销上一步操作         | -                | `void`    |
| `redo()`           | 重做上一步操作         | -                | `void`    |
| `pushCommand(cmd)` | 将新命令压入撤销栈     | `Command`        | `void`    |
| `canUndo`          | 是否可撤销             | -                | `boolean` |
| `canRedo`          | 是否可重做             | -                | `boolean` |
| `clear()`          | 清空所有历史记录       | -                | `void`    |

**命令记录策略**：

| 操作 | 记录内容              | Undo           | Redo           |
| :--- | :-------------------- | :------------- | :------------- |
| 新增 | 对象 JSON + UUID      | 按 UUID 删除   | 按 JSON 重建   |
| 删除 | 对象 JSON + 层级 Index | 按 JSON+Index 插回 | 按 UUID 删除 |
| 修改 | UUID + prevState + nextState | 应用 prevState | 应用 nextState |

**关键机制**：
- **防死循环锁**：执行 undo/redo 前置 `isProcessing = true`，阻断事件钩子的二次入栈
- **只记录终态**：忽略拖拽中间过程（`object:moving`），仅在 `object:modified` 终点时生成命令
- **批量原子化**：多选操作打包为 `MacroCommand`，撤销时整体回退算一步
- **栈深度限制**：`undoStack` 最多 50 步；新操作时清空 `redoStack`

### `useEditorStore` (`src/store/useEditorStore.ts`)

Zustand 全局状态管理：

- **状态字段**：`editor`（CanvasEditor 实例）、`selectedIds`（选中元素列表）、`canUndo` / `canRedo`
- **操作方法**：`initEditor`（初始化画布）、`syncState`（同步画布状态到 Store）
- **⚠️ 注意**：组件只读 Store 状态 + 调用 CanvasEditor API，禁止在组件内直接操作 fabric 对象

------

## 开发规范

### 代码风格

```typescript
// ✅ 正确：通过 CanvasEditor API 操作画布
const editor = useEditorStore((s) => s.editor);
editor.addElement({ type: 'rect', width: 100, height: 100 });

// ❌ 错误：在组件中直接操作 fabric.Canvas
const canvas = editor.getCanvas();
canvas.add(new fabric.Rect({ width: 100, height: 100 })); // 禁止！
```

### 命名规范

| 类型      | 规范        | 示例              |
| :-------- | :---------- | :---------------- |
| 接口/类型 | PascalCase  | `EditorState`     |
| 函数/变量 | camelCase   | `addElement`      |
| 常量      | UPPER_SNAKE | `MAX_UNDO_STEPS`  |
| 私有成员  | `_` 前缀    | `_isProcessing`   |
| 组件      | PascalCase  | `PropertyPanel`   |
| Hook      | `use` 前缀  | `useEditorStore`  |

### 类型安全

- 禁止使用 `any`，优先使用 `unknown` + 类型守卫
- 公共 API 必须显式标注参数类型和返回值类型
- 编译选项：`strict: true`（已启用 `noUnusedLocals`、`noUnusedParameters`、`noFallthroughCasesInSwitch`）

------

## 开发任务导航

| 任务               | 位置                                |
| :----------------- | :---------------------------------- |
| 添加新组件         | `src/components/[Component].tsx`    |
| 修改画布核心逻辑   | `src/core/CanvasEditor.ts`          |
| 修改撤销/重做逻辑  | `src/core/HistoryManager.ts`        |
| 添加工具函数       | `src/core/utils.ts`                 |
| 更新状态管理       | `src/store/useEditorStore.ts`       |
| 定义/修改类型      | `src/types/index.ts`                |
| 修改构建配置       | `vite.config.ts`                    |
| 修改 TS 配置       | `tsconfig.app.json`                 |
| 修改 ESLint 配置   | `eslint.config.js`                  |

------

## 数据流

```
用户操作画布
    │
    ▼
Fabric.js 事件触发（object:modified 等）
    │
    ▼
CanvasEditor 拦截处理
    │
    ├──→ HistoryManager 记录 Command ──→ 支持 Undo/Redo
    │
    └──→ 更新 Zustand Store ──→ React 组件响应式更新

用户操作面板/工具栏
    │
    ▼
调用 CanvasEditor API
    │
    ▼
修改 Fabric 对象 → 画布重绘
    │
    └──→ HistoryManager 记录 Command
```

### 核心数据流说明

| 流程方向          | 触发源             | 处理逻辑                                       | 最终效果            |
| :---------------- | :----------------- | :--------------------------------------------- | :------------------ |
| 画布 → UI         | 用户拖拽/变换画布对象 | Fabric 事件 → CanvasEditor 拦截 → 同步 Zustand | 属性面板实时更新    |
| UI → 画布         | 用户操作工具栏/面板   | 调用 CanvasEditor API → 修改 Fabric 对象       | 画布重绘            |
| 撤销/重做         | 用户点击 Undo/Redo   | HistoryManager 弹出 Command 并执行              | 画布恢复到目标状态  |

------

## 技术栈

| 层级             | 技术                                    |
| :--------------- | :-------------------------------------- |
| **画布引擎**     | Fabric.js ^7.2.0                        |
| **UI 框架**      | React ^19.2.4                           |
| **语言**         | TypeScript ~5.9.3                       |
| **状态管理**     | Zustand                                 |
| **样式方案**     | CSS（原生）                              |
| **构建工具**     | Vite ^8.0.1 + @vitejs/plugin-react      |
| **代码规范**     | ESLint ^9.39 + typescript-eslint ^8.57   |

------

## 最佳实践

### 核心原则

1. **Core/View 分离**：画布操作逻辑全部封装在 `CanvasEditor` 中，React 组件仅消费状态和调用 API
2. **命令模式驱动**：所有可撤销操作必须生成 `Command` 对象，禁止绕过 `HistoryManager` 直接修改画布
3. **单一数据源**：画布状态通过 Zustand Store 同步到 UI，避免 React state 与 Fabric 状态不一致
4. **UUID 寻址**：所有元素操作基于 UUID，不依赖 Fabric 内部索引

### 性能优化

- **增量记录**：Undo/Redo 使用命令模式记录增量变更，避免 `toJSON` 全量快照的性能开销
- **终态捕获**：只在 `object:modified` 事件时记录状态，忽略 `object:moving` 等高频中间事件
- **栈深度限制**：`undoStack` 最多保留 50 步，防止内存持续增长

### 测试要求

| 测试类型 | 覆盖范围                                     | 工具              |
| :------- | :------------------------------------------- | :---------------- |
| 单元测试 | CanvasEditor API、HistoryManager 命令执行逻辑 | Vitest            |
| 集成测试 | 组件与 Store/Core 层交互                      | Vitest + React Testing Library |
| E2E 测试 | 画布操作全流程（增删改 + Undo/Redo）          | Playwright        |

------

## 环境配置

### 开发环境要求

- Node.js：>= 18.x（推荐 20.x+）
- 包管理器：pnpm
- 浏览器：Chrome / Edge / Firefox（最新版）

### 常用命令

```bash
pnpm install       # 安装依赖
pnpm run dev       # 启动开发服务器（Vite HMR）
pnpm run build     # TypeScript 编译 + Vite 构建生产包
pnpm run lint      # ESLint 代码检查
pnpm run preview   # 预览生产构建产物
```

------

## 扩展指南

### 添加新的画布操作

1. 在 `src/core/CanvasEditor.ts` 中添加操作方法（如 `rotateElement(id, angle)`）
2. 在 `src/core/HistoryManager.ts` 中定义对应的 `Command`（包含 `undo()` 和 `redo()` 实现）
3. 在 `src/types/index.ts` 中补充类型定义
4. 在 `src/store/useEditorStore.ts` 中同步更新相关状态
5. 在 `src/components/` 中创建或更新 UI 组件调用新 API

### 添加新组件

1. 在 `src/components/` 下创建 `[ComponentName].tsx`
2. 通过 `useEditorStore` 获取编辑器实例和状态
3. 调用 `CanvasEditor` API 实现交互逻辑
4. 在 `src/types/index.ts` 中导出组件的 Props 类型定义

------

## 注意事项

### 开发时注意

- 所有画布操作必须通过 `CanvasEditor` API，**禁止**在组件中直接操作 `fabric.Canvas` 实例
- 执行 Undo/Redo 时必须加 `isProcessing` 防死循环锁，避免事件钩子触发二次入栈
- 多选批量操作必须打包为 `MacroCommand`，确保撤销时整体回退

### 常见问题

| 问题                              | 解决方案                                                       |
| :-------------------------------- | :------------------------------------------------------------- |
| Undo/Redo 死循环                  | 检查 `isProcessing` 锁是否正确设置，确保 undo/redo 执行期间阻断事件钩子 |
| 画布状态与 UI 不同步              | 确认操作后调用了 `syncState()` 同步 Zustand Store              |
| 拖拽过程产生大量历史记录          | 只监听 `object:modified` 终态事件，忽略 `object:moving` 中间事件 |
| 多选操作撤销时只回退了一个对象    | 检查是否正确使用 `MacroCommand` 打包子命令                     |
| 删除后 Undo 元素层级位置错误      | 删除时记录 `layerIndex`，恢复时按原始 Index 插回               |
