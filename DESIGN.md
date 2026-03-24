# Fabric.js 画布编辑器 — 设计与技术方案

## 一、技术栈
React 19 + TypeScript + Fabric.js + Zustand + Vite

## 二、架构设计（两层）
- **Core 层**：`CanvasEditor` 类，封装 `fabric.Canvas` 实例，提供统一的增删改查 API。
- **View 层**：React 组件消费 Zustand 状态，通过调用 Core 层 API 操作画布。

> 核心原则：React 组件**不直接操作** `fabric.Canvas`，统一走 `CanvasEditor` 的方法。

## 三、基础功能
1. **UUID 标识**：每个元素创建时注入唯一 `id`，所有操作基于此寻址。
2. **元素 CRUD**：`addElement()` / `removeElement(id)` / `updateElement(id, props)`。
3. **层级管理**：封装 `bringForward` / `sendBackward` / `bringToFront` / `sendToBack`。
4. **组合/解组**：多选后 Group 合并散件，Ungroup 反向拆解回原坐标。

## 四、Undo/Redo 设计（命令模式）

### 核心思路
不用全量快照（`toJSON` 太重），改用 **Command 命令模式**，只记录每次操作的增量数据。

### 数据结构
```
Command { type, undo(), redo() }
undoStack: Command[]   // 最多50步
redoStack: Command[]   // 新操作时清空
```

### 各操作的记录策略

| 操作 | 记录内容 | Undo | Redo |
|------|---------|------|------|
| 新增 | 对象JSON + UUID | 按UUID删除 | 按JSON重建 |
| 删除 | 对象JSON + 层级Index | 按JSON+Index插回 | 按UUID删除 |
| 修改 | UUID + prevState + nextState | 应用prevState | 应用nextState |

### 关键机制
1. **防死循环锁**：执行 undo/redo 前置 `isProcessing = true`，阻断事件钩子的二次入栈，执行完毕后解锁。
2. **只记录终态**：忽略拖拽中间过程（`object:moving`），仅在 `object:modified` 终点时对比起点状态生成一条 Command。
3. **批量操作原子化**：多选操作打包为一个 MacroCommand（内含多个子命令），撤销时整体回退算一步。

## 五、目录结构
```
src/
├── core/
│   ├── CanvasEditor.ts      # 编辑器核心类
│   ├── HistoryManager.ts    # Undo/Redo 管理器
│   └── utils.ts             # UUID生成等工具
├── store/
│   └── useEditorStore.ts    # Zustand 全局状态
├── components/
│   ├── Canvas.tsx           # 画布挂载组件
│   ├── Toolbar.tsx          # 工具栏
│   └── PropertyPanel.tsx    # 属性面板
└── types/
    └── index.ts             # TS 类型定义
```

## 六、数据流
```
用户操作画布 → Fabric事件触发 → CanvasEditor拦截 → 更新Zustand → React组件更新
用户操作面板 → 调用CanvasEditor API → 修改Fabric对象 → 画布重绘
```
