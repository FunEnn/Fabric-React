import { useEditorStore } from '../store/useEditorStore';
import {
  MdRectangle, MdRadioButtonUnchecked, MdChangeHistory, MdTitle,
  MdPanoramaWideAngle, MdHexagon, MdHorizontalRule, MdAddPhotoAlternate,
  MdEdit, MdUndo, MdRedo, MdImage, MdSave, MdFolderOpen, MdDelete,
  MdVerticalAlignTop, MdArrowUpward, MdArrowDownward, MdVerticalAlignBottom,
  MdGroup, MdGroupOff
} from 'react-icons/md';

/**
 * 工具栏组件
 *
 * 提供添加元素、Undo/Redo、删除、层级管理、组合/解组等操作按钮。
 */
export const Toolbar = () => {
  const editor = useEditorStore((s) => s.editor);
  const canUndo = useEditorStore((s) => s.canUndo);
  const canRedo = useEditorStore((s) => s.canRedo);
  const isDrawingMode = useEditorStore((s) => s.isDrawingMode);
  const setIsDrawingMode = useEditorStore((s) => s.setIsDrawingMode);
  const selectedIds = useEditorStore((s) => s.selectedIds);

  const toggleDrawingMode = () => {
    if (!editor) return;
    const newMode = !isDrawingMode;
    editor.setDrawingMode(newMode);
    setIsDrawingMode(newMode);
  };

  const hasSelection = selectedIds.length > 0;
  const hasMultiSelection = selectedIds.length > 1;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      editor?.addElement({ type: 'image', url: dataUrl });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <aside className="toolbar">
      <h2 className="toolbar-title">工具栏</h2>

      {/* ── 添加元素 ── */}
      <section className="toolbar-section">
        <h3 className="section-title">添加元素</h3>
        <div className="button-grid">
          <button
            className="tool-btn"
            onClick={() => editor?.addElement({ type: 'rect' })}
            title="添加矩形"
          >
            <MdRectangle className="tool-icon" />
            <span className="tool-label">矩形</span>
          </button>
          <button
            className="tool-btn"
            onClick={() => editor?.addElement({ type: 'circle' })}
            title="添加圆形"
          >
            <MdRadioButtonUnchecked className="tool-icon" />
            <span className="tool-label">圆形</span>
          </button>
          <button
            className="tool-btn"
            onClick={() => editor?.addElement({ type: 'triangle' })}
            title="添加三角形"
          >
            <MdChangeHistory className="tool-icon" />
            <span className="tool-label">三角形</span>
          </button>
          <button
            className="tool-btn"
            onClick={() => editor?.addElement({ type: 'text' })}
            title="添加文字"
          >
            <MdTitle className="tool-icon" />
            <span className="tool-label">文字</span>
          </button>
          <button
            className="tool-btn"
            onClick={() => editor?.addElement({ type: 'ellipse' })}
            title="添加椭圆"
          >
            <MdPanoramaWideAngle className="tool-icon" />
            <span className="tool-label">椭圆</span>
          </button>
          <button
            className="tool-btn"
            onClick={() => editor?.addElement({ type: 'polygon' })}
            title="添加多边形"
          >
            <MdHexagon className="tool-icon" />
            <span className="tool-label">多边形</span>
          </button>
          <button
            className="tool-btn"
            onClick={() => editor?.addElement({ type: 'line' })}
            title="添加线段"
          >
            <MdHorizontalRule className="tool-icon" />
            <span className="tool-label">线段</span>
          </button>
          <label className="tool-btn" title="添加图片" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', margin: 0 }}>
            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
            <MdAddPhotoAlternate className="tool-icon" />
            <span className="tool-label">图片</span>
          </label>
        </div>
      </section>

      {/* ── 绘图操作 ── */}
      <section className="toolbar-section">
        <h3 className="section-title">绘图</h3>
        <div className="button-grid">
          <button
            className={`tool-btn ${isDrawingMode ? 'active' : ''}`}
            onClick={toggleDrawingMode}
            title="自由绘制"
            style={{
              background: isDrawingMode ? 'rgba(203, 166, 247, 0.15)' : 'transparent',
              borderColor: isDrawingMode ? '#cba6f7' : 'transparent',
              color: isDrawingMode ? '#cba6f7' : '#cdd6f4'
            }}
          >
            <MdEdit className="tool-icon" />
            <span className="tool-label">画笔</span>
          </button>
        </div>
      </section>

      {/* ── 历史操作 ── */}
      <section className="toolbar-section">
        <h3 className="section-title">历史操作</h3>
        <div className="button-grid">
          <button
            className="tool-btn"
            onClick={() => editor?.undo()}
            disabled={!canUndo}
            title="撤销 (Ctrl+Z)"
          >
            <MdUndo className="tool-icon" />
            <span className="tool-label">撤销</span>
          </button>
          <button
            className="tool-btn"
            onClick={() => editor?.redo()}
            disabled={!canRedo}
            title="重做 (Ctrl+Y)"
          >
            <MdRedo className="tool-icon" />
            <span className="tool-label">重做</span>
          </button>
        </div>
      </section>

      {/* ── 文件操作 ── */}
      <section className="toolbar-section">
        <h3 className="section-title">文件导出/导入</h3>
        <div className="button-grid">
          <button
            className="tool-btn"
            onClick={() => {
              if (editor) {
                const data = editor.exportToImage({ multiplier: 2 });
                import('../core/utils').then(({ downloadFile }) => downloadFile(data, 'my-design.png'));
              }
            }}
            title="导出高清PNG"
          >
            <MdImage className="tool-icon" />
            <span className="tool-label">PNG</span>
          </button>
          <button
            className="tool-btn"
            onClick={() => {
              if (editor) {
                const jsonObj = editor.exportToJSON();
                import('../core/utils').then(({ downloadJson }) => downloadJson(jsonObj, 'my-design.json'));
              }
            }}
            title="保存工程数据为JSON"
          >
            <MdSave className="tool-icon" />
            <span className="tool-label">导出</span>
          </button>
          <label className="tool-btn" title="从JSON导入工程" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', margin: 0 }}>
            <input
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file || !editor) return;
                const reader = new FileReader();
                reader.onload = async (event) => {
                  try {
                    const jsonContent = event.target?.result as string;
                    await editor.importFromJSON(jsonContent);
                  } catch (err) {
                    console.error('导入失败:', err);
                    alert('文件格式错误或已损坏');
                  }
                };
                reader.readAsText(file);
                e.target.value = ''; // 允许重复选择同名文件
              }}
            />
            <MdFolderOpen className="tool-icon" />
            <span className="tool-label">导入</span>
          </label>
        </div>
      </section>

      {/* ── 元素操作 ── */}
      <section className="toolbar-section">
        <h3 className="section-title">元素操作</h3>
        <div className="button-grid">
          <button
            className="tool-btn danger"
            onClick={() => editor?.removeSelected()}
            disabled={!hasSelection}
            title="删除 (Delete)"
          >
            <MdDelete className="tool-icon" />
            <span className="tool-label">删除</span>
          </button>
        </div>
      </section>

      {/* ── 层级管理 ── */}
      <section className="toolbar-section">
        <h3 className="section-title">层级管理</h3>
        <div className="button-grid">
          <button
            className="tool-btn"
            onClick={() => selectedIds[0] && editor?.bringToFront(selectedIds[0])}
            disabled={!hasSelection}
            title="置顶"
          >
            <MdVerticalAlignTop className="tool-icon" />
            <span className="tool-label">置顶</span>
          </button>
          <button
            className="tool-btn"
            onClick={() => selectedIds[0] && editor?.bringForward(selectedIds[0])}
            disabled={!hasSelection}
            title="上移"
          >
            <MdArrowUpward className="tool-icon" />
            <span className="tool-label">上移</span>
          </button>
          <button
            className="tool-btn"
            onClick={() => selectedIds[0] && editor?.sendBackward(selectedIds[0])}
            disabled={!hasSelection}
            title="下移"
          >
            <MdArrowDownward className="tool-icon" />
            <span className="tool-label">下移</span>
          </button>
          <button
            className="tool-btn"
            onClick={() => selectedIds[0] && editor?.sendToBack(selectedIds[0])}
            disabled={!hasSelection}
            title="置底"
          >
            <MdVerticalAlignBottom className="tool-icon" />
            <span className="tool-label">置底</span>
          </button>
        </div>
      </section>

      {/* ── 组合操作 ── */}
      <section className="toolbar-section">
        <h3 className="section-title">组合操作</h3>
        <div className="button-grid">
          <button
            className="tool-btn"
            onClick={() => editor?.group()}
            disabled={!hasMultiSelection}
            title="组合 (Ctrl+G)"
          >
            <MdGroup className="tool-icon" />
            <span className="tool-label">组合</span>
          </button>
          <button
            className="tool-btn"
            onClick={() => editor?.ungroup()}
            disabled={!hasSelection}
            title="解组 (Ctrl+Shift+G)"
          >
            <MdGroupOff className="tool-icon" />
            <span className="tool-label">解组</span>
          </button>
        </div>
      </section>
    </aside>
  );
}
