import { useEffect, useRef } from 'react';
import { CanvasEditor } from '../core/editor/CanvasEditor';
import { useEditorStore } from '../store/useEditorStore';

/** 画布默认尺寸 */
const CANVAS_WIDTH = 900;
const CANVAS_HEIGHT = 600;

/**
 * 画布挂载组件
 *
 * 负责创建 <canvas> 元素、初始化 CanvasEditor、绑定键盘快捷键，
 * 以及在组件卸载时清理资源。
 */
export function Canvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const setEditor = useEditorStore((s) => s.setEditor);
  const setSelectedIds = useEditorStore((s) => s.setSelectedIds);
  const syncHistoryState = useEditorStore((s) => s.syncHistoryState);

  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;

    // 创建编辑器实例
    const editor = new CanvasEditor();
    editor.init(canvasEl, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 连接选中状态回调 → Zustand
    editor.setOnSelectionChange((ids) => {
      setSelectedIds(ids);
    });

    // 初始化时加载本地缓存
    editor.loadFromLocal();

    // 连接历史状态回调 → Zustand
    editor.history.setOnChange((canUndo, canRedo) => {
      syncHistoryState(canUndo, canRedo);
    });

    // 连接元素属性变化回调 → Zustand
    editor.setOnElementChange(() => {
      useEditorStore.getState().incrementRevision();
    });

    // 绑定键盘快捷键
    const unbindKeyboard = editor.bindKeyboard();

    // 写入 Store
    setEditor(editor);

    return () => {
      unbindKeyboard();
      editor.dispose();
    };
  }, [setEditor, setSelectedIds, syncHistoryState]);

  return (
    <div className="canvas-wrapper">
      <canvas ref={canvasRef} />
    </div>
  );
}
