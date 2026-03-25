/**
 * 全局类型定义
 */
import type { CanvasEditor } from '../core/editor/CanvasEditor';


/** 命令接口 — Undo/Redo 的最小单元 */
export interface Command {
  undo(): void;
  redo(): void;
}

/** 支持的元素类型 */
export type ElementType = 'rect' | 'circle' | 'triangle' | 'text' | 'ellipse' | 'polygon' | 'line' | 'image';

/** 添加元素的配置参数 */
export interface AddElementOptions {
  type: ElementType;
  left?: number;
  top?: number;
  width?: number;
  height?: number;
  radius?: number;
  rx?: number;
  ry?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  text?: string;
  fontSize?: number;
  points?: Array<{ x: number; y: number }>;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  url?: string;
}

/** 导出配置参数 */
export interface ExportOptions {
  format?: 'png' | 'jpeg';
  quality?: number;
  multiplier?: number;
}

/** HistoryManager 状态变化回调 */
export type HistoryChangeCallback = (canUndo: boolean, canRedo: boolean) => void;

/** Zustand Store 状态类型 */
export interface EditorState {
  /** CanvasEditor 实例（初始化后赋值） */
  editor: CanvasEditor | null;
  /** 当前选中的元素 ID 列表 */
  selectedIds: string[];
  /** 是否可撤销 */
  canUndo: boolean;
  /** 是否可重做 */
  canRedo: boolean;
  /** 元素属性修订版本号（用于触发 PropertyPanel 重新渲染） */
  elementRevision: number;
  /** 是否处于自由绘制模式 */
  isDrawingMode: boolean;
}

/** Zustand Store 操作方法 */
export interface EditorActions {
  /** 设置编辑器实例 */
  setEditor: (editor: CanvasEditor) => void;
  /** 设置选中元素 ID 列表 */
  setSelectedIds: (ids: string[]) => void;
  /** 同步 Undo/Redo 状态 */
  syncHistoryState: (canUndo: boolean, canRedo: boolean) => void;
  /** 增加元素修订版本号 */
  incrementRevision: () => void;
  /** 设置绘图模式 */
  setIsDrawingMode: (isDrawing: boolean) => void;
}
