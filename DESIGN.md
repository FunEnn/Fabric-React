# Fabric.js 画布编辑器 — 设计与技术方案

## 一、技术栈
React 19 + TypeScript + Fabric.js (v7) + Zustand + Vite + react-icons

## 二、架构设计（Facade 与分离的多层管理机制）
- **Core 引擎层**：以 `CanvasEditor` 作为 Facade（外观模式），内部细分为专责的管理器族：
  - `ElementManager`: 负责元素增删改
  - `LayerManager`: 负责元素的层级移动（置顶、置底等）
  - `GroupManager`: 负责元素的组合与解组
  - `EventManager`: 专门收集并分发键盘、鼠标等交互事件
  - `HistorySyncManager`: 负责缓冲及防抖同步快照
  - `ExportManager`: 负责数据的导出（图像、SVG、JSON）与导入恢复工程
- **Store 状态层**：Zustand 进行单一数据源的驱动，存放 React UI 和 Fabric 之间的数据映射。
- **View UI层**：React 组件（如 Toolbar、PropertyPanel）基于 Store 响应渲染，不触碰画布底层对象逻辑，一切修改通过核心层暴露的方法下发。

> 核心原则：React 组件**不直接操作** `fabric.Canvas`，统一走 `CanvasEditor` 的 Facade 方法。

## 三、基础功能与增强能力
1. **元素类型支持**：矩形、圆形、三角形、线段、多边形、椭圆、图片（内置多达 6 种高级滤镜）及文本。
2. **多模式支持**：支持常规选中变换模式与自由画笔模式。
3. **高互动 UI**：使用 `react-icons` 增强了编辑器的可视体验。
4. **参数配置与实时约束**：属性面板提供对位置、尺寸、填色、透明度和旋转的即时调节，且加入旋转锁定、平滑输入焦点优化（屏蔽前导零引发的操作异常）。
5. **导入与导出**：支持输出高清 PNG 图像片段、SVG 源码，提供基于增量的 JSON 序列化功能并且支持重新加载（导入）工程文件来恢复编辑历史！

## 四、Undo/Redo 设计（命令模式）

### 核心思路
不用全量快照（`toJSON` 太重），改用 **Command 命令模式**，只记录每次操作的增量数据，并在导入工程或重置场景时即时清理保证内存健康。

### 数据结构
```typescript
Command { type, undo(), redo() }
undoStack: Command[]   // 最多限定长度（如 50 步）
redoStack: Command[]   // 新操作时清空
```

### 关键机制
1. **防死循环锁**：执行 undo/redo 前置 `isProcessing = true`，阻断执行期间被事件监听器重复拦截从而形成污染的隐患。
2. **只记录终态**：配合 `HistorySyncManager` 进行节流及终态对比，仅在修改的终点（如 `object:modified` 放开鼠标时）生成一次历史记录。
3. **批量操作原子化**：多选操作打包为一个 MacroCommand，从而不管选择框框住多少元素，撤销时确保能够像单兵操作一样稳定回退到上一个可用场景。

## 五、目录结构
```text
src/
├── core/
│   ├── editor/
│   │   ├── CanvasEditor.ts        # 面向外围的统一外观入口
│   │   ├── ElementManager.ts      # 负责元素操作细节
│   │   ├── LayerManager.ts        # 负责层叠渲染
│   │   └── ...                    # 包含解耦的其他拆分功能模块
│   ├── HistoryManager.ts          # Undo/Redo 管理核心
│   └── utils.ts                   # 独立下载、UUID生成等辅助库
├── store/
│   └── useEditorStore.ts          # Zustand 全局状态定义
├── components/
│   ├── Canvas.tsx                 # 画布容器及 DOM 挂载口
│   ├── Toolbar.tsx                # 左侧含 Material Design 图标的工具栏
│   └── PropertyPanel.tsx          # 右侧详尽的动态属性控制窗
└── types/
    └── index.ts                   # 包含类型守卫支持的交互指令和接口定义
```

## 六、重构里程碑与数据流向
```text
用户操作核心区 → Fabric事件钩子触发 → CanvasEditor各独立Manager处理分发 → History 录入 → Update Zustand。
属性面板/左面板点击 → CanvasEditor 对外API暴露口 → 特定 Manager 修改内部模型 → 画布重绘引擎捕获结果。
```
