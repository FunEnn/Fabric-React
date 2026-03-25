import { create } from 'zustand';
import type { EditorState, EditorActions } from '../types';

/**
 * Zustand 全局状态 Store
 *
 * 管理编辑器实例、选中状态和 Undo/Redo 状态。
 * 组件只读 Store 状态 + 调用 CanvasEditor API，禁止在组件内直接操作 fabric 对象。
 */
export const useEditorStore = create<EditorState & EditorActions>((set) => ({
  // ── 状态 ──
  editor: null,
  selectedIds: [],
  canUndo: false,
  canRedo: false,
  elementRevision: 0, // 初始值为 0
  isDrawingMode: false,

  // ── 操作 ──
  setEditor: (editor) => set({ editor }),
  setSelectedIds: (ids) => set({ selectedIds: ids }),
  syncHistoryState: (canUndo, canRedo) => set({ canUndo, canRedo }),
  incrementRevision: () => set((state) => ({ elementRevision: state.elementRevision + 1 })),
  setIsDrawingMode: (isDrawingMode) => set({ isDrawingMode }),
}));
