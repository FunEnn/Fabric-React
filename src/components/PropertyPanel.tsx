import { useEditorStore } from '../store/useEditorStore';

/**
 * 属性面板组件
 *
 * 选中元素时显示其属性（位置、尺寸、颜色、透明度、旋转角度）。
 * 修改属性值时调用 editor.updateElement() 实时更新画布。
 */
export function PropertyPanel() {
  const editor = useEditorStore((s) => s.editor);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const elementRevision = useEditorStore((s) => s.elementRevision);
  const isDrawingMode = useEditorStore((s) => s.isDrawingMode);

  if (isDrawingMode) {
    return (
      <aside className="property-panel" data-revision={elementRevision}>
        <h2 className="panel-title">属性面板 (画笔)</h2>
        <div className="property-group">
          <h3 className="group-title">外观</h3>
          <div className="property-row">
            <label>颜色</label>
            <input
              type="color"
              value={editor?.getBrushColor() || '#000000'}
              onChange={(e) => editor?.setBrushColor(e.target.value)}
            />
          </div>
          <div className="property-row">
            <label>粗细</label>
            <input
              type="range"
              min={1}
              max={50}
              value={editor?.getBrushWidth() || 5}
              onChange={(e) => editor?.setBrushWidth(Number(e.target.value))}
            />
            <span className="unit">{editor?.getBrushWidth() || 5}px</span>
          </div>
        </div>
      </aside>
    );
  }

  const id = selectedIds[0];
  const props = id ? editor?.getElementProps(id) : null;

  const handleChange = (key: string, value: unknown) => {
    if (key === 'angle') {
      let angle = Number(value);
      if (angle > 360) angle = 360;
      if (angle < 0) angle = 0;
      editor?.updateElementAngle(id, angle);
      return;
    }

    let finalValue = value;
    const canvasWidth = editor?.canvas?.width || 800;
    const canvasHeight = editor?.canvas?.height || 600;

    // 限制位置不超出画布
    if (key === 'left') {
      const currentWidth = Number(props?.width) || 0;
      finalValue = Math.max(0, Math.min(Number(value), canvasWidth - currentWidth));
    } else if (key === 'top') {
      const currentHeight = Number(props?.height) || 0;
      finalValue = Math.max(0, Math.min(Number(value), canvasHeight - currentHeight));
    }

    editor?.updateElement(id, { [key]: finalValue });
  };

  // 无选中元素时的提示
  if (selectedIds.length === 0) {
    const allElements = editor?.getAllElements() || [];
    return (
      <aside className="property-panel" data-revision={elementRevision}>
        <h2 className="panel-title">属性面板</h2>
        {allElements.length === 0 ? (
          <div className="panel-empty">
            <p>选中画布上的元素</p>
            <p>以查看和编辑其属性</p>
          </div>
        ) : (
          <div className="element-list" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <h3 className="group-title" style={{ marginBottom: '8px' }}>元素列表</h3>
            <div className="list-container" style={{ display: 'flex', flexDirection: 'column', gap: '6px', overflowY: 'auto', paddingRight: '4px' }}>
              {allElements.map((el) => (
                <div
                  key={el.id}
                  className="list-item"
                  style={{
                    padding: '8px 10px',
                    background: '#11111b',
                    border: '1px solid #313244',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    transition: 'border-color 0.2s, background 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#cba6f7';
                    e.currentTarget.style.background = '#181825';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#313244';
                    e.currentTarget.style.background = '#11111b';
                  }}
                  onClick={() => editor?.selectElement(el.id)}
                >
                  <span style={{ color: '#cdd6f4', fontSize: '13px', textTransform: 'capitalize', fontWeight: 500 }}>{el.type}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: '#6c7086', fontSize: '11px', fontFamily: 'monospace' }}>{el.id.slice(0, 8)}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        editor?.removeElement(el.id);
                      }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#f38ba8',
                        cursor: 'pointer',
                        padding: '2px 4px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: 0.7,
                        transition: 'opacity 0.2s, transform 0.1s',
                        borderRadius: '4px'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.opacity = '1';
                        e.currentTarget.style.background = 'rgba(243, 139, 168, 0.15)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.opacity = '0.7';
                        e.currentTarget.style.background = 'transparent';
                      }}
                      onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.9)'}
                      onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
                      title="删除元素"
                    >
                      🗑
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </aside>
    );
  }

  // 多选时的提示
  if (selectedIds.length > 1) {
    return (
      <aside className="property-panel" data-revision={elementRevision}>
        <h2 className="panel-title">属性面板</h2>
        <div className="panel-empty">
          <p>已选中 {selectedIds.length} 个元素</p>
          <p>请选中单个元素以编辑属性</p>
        </div>
      </aside>
    );
  }

  if (!props) {
    return (
      <aside className="property-panel" data-revision={elementRevision}>
        <h2 className="panel-title">属性面板</h2>
        <div className="panel-empty">
          <p>无法获取元素属性</p>
        </div>
      </aside>
    );
  }

  return (
    <aside className="property-panel" data-revision={elementRevision}>
      <h2 className="panel-title">属性面板</h2>

      <div className="property-group">
        <h3 className="group-title">基本信息</h3>
        <div className="property-row">
          <label>类型</label>
          <span className="property-value">{String(props.type)}</span>
        </div>
        <div className="property-row">
          <label>ID</label>
          <span className="property-value id-value" title={String(props.id)}>
            {String(props.id).slice(0, 8)}…
          </span>
        </div>
      </div>

      <div className="property-group">
        <h3 className="group-title">位置</h3>
        <div className="property-row">
          <label>X</label>
          <input
            type="number"
            value={Number(props.left).toString()}
            onChange={(e) => handleChange('left', e.target.value === '' ? 0 : Number(e.target.value))}
            onFocus={(e) => e.target.select()}
          />
        </div>
        <div className="property-row">
          <label>Y</label>
          <input
            type="number"
            value={Number(props.top).toString()}
            onChange={(e) => handleChange('top', e.target.value === '' ? 0 : Number(e.target.value))}
            onFocus={(e) => e.target.select()}
          />
        </div>
      </div>

      <div className="property-group">
        <h3 className="group-title">尺寸</h3>
        <div className="property-row">
          <label>宽度</label>
          <input
            type="number"
            value={Number(props.width).toString()}
            onChange={(e) => {
              const canvasWidth = editor?.canvas?.width || 800;
              const maxW = canvasWidth - (Number(props.left) || 0);
              const val = e.target.value === '' ? 1 : Number(e.target.value);
              const w = Math.max(1, Math.min(val, maxW));
              // 直接设置宽度（需重置 scaleX 为 1 再设 width）
              editor?.updateElement(id, { width: w, scaleX: 1 });
            }}
            onFocus={(e) => e.target.select()}
            min={1}
            disabled={props.type === 'image'}
            title={props.type === 'image' ? '图片不支持在面板内直接修改尺寸，请在画布中拖拽缩放' : undefined}
          />
        </div>
        <div className="property-row">
          <label>高度</label>
          <input
            type="number"
            value={Number(props.height).toString()}
            onChange={(e) => {
              const canvasHeight = editor?.canvas?.height || 600;
              const maxH = canvasHeight - (Number(props.top) || 0);
              const val = e.target.value === '' ? 1 : Number(e.target.value);
              const h = Math.max(1, Math.min(val, maxH));
              editor?.updateElement(id, { height: h, scaleY: 1 });
            }}
            onFocus={(e) => e.target.select()}
            min={1}
            disabled={props.type === 'image'}
            title={props.type === 'image' ? '图片不支持在面板内直接修改尺寸，请在画布中拖拽缩放' : undefined}
          />
        </div>
      </div>

      <div className="property-group">
        <h3 className="group-title">外观</h3>
        <div className="property-row">
          <label>填充色</label>
          <input
            type="color"
            value={String(props.fill ?? '#000000')}
            onChange={(e) => handleChange('fill', e.target.value)}
          />
        </div>
        <div className="property-row">
          <label>透明度</label>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={Number(props.opacity ?? 1)}
            onChange={(e) => handleChange('opacity', Number(e.target.value))}
          />
          <span className="range-value">{Math.round(Number(props.opacity ?? 1) * 100)}%</span>
        </div>
        <div className="property-row">
          <label>旋转</label>
          <input
            type="number"
            value={Number(props.angle).toString()}
            onChange={(e) => handleChange('angle', e.target.value === '' ? 0 : Number(e.target.value))}
            onFocus={(e) => e.target.select()}
            min={0}
            max={360}
          />
          <span className="unit">°</span>
        </div>
      </div>

      {props.type === 'image' && (
        <div className="property-group">
          <h3 className="group-title">图片滤镜</h3>
          <div className="property-row">
            <label>灰度 (Grayscale)</label>
            <input
              type="checkbox"
              checked={!!(props.filters as any)?.Grayscale}
              onChange={(e) => editor?.updateImageFilter(id, 'Grayscale', null, e.target.checked)}
            />
          </div>
          <div className="property-row">
            <label>反色 (Invert)</label>
            <input
              type="checkbox"
              checked={!!(props.filters as any)?.Invert}
              onChange={(e) => editor?.updateImageFilter(id, 'Invert', null, e.target.checked)}
            />
          </div>
          <div className="property-row">
            <label>老照片 (Sepia)</label>
            <input
              type="checkbox"
              checked={!!(props.filters as any)?.Sepia}
              onChange={(e) => editor?.updateImageFilter(id, 'Sepia', null, e.target.checked)}
            />
          </div>
          <div className="property-row">
            <label>模糊 (Blur)</label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={(props.filters as any)?.Blur?.blur || 0}
              onChange={(e) => {
                const val = Number(e.target.value);
                editor?.updateImageFilter(id, 'Blur', { blur: val }, val > 0);
              }}
            />
          </div>
          <div className="property-row">
            <label>亮度调整</label>
            <input
              type="range"
              min={-1}
              max={1}
              step={0.05}
              value={(props.filters as any)?.Brightness?.brightness || 0}
              onChange={(e) => {
                const val = Number(e.target.value);
                editor?.updateImageFilter(id, 'Brightness', { brightness: val }, val !== 0);
              }}
            />
          </div>
          <div className="property-row">
            <label>对比度</label>
            <input
              type="range"
              min={-1}
              max={1}
              step={0.05}
              value={(props.filters as any)?.Contrast?.contrast || 0}
              onChange={(e) => {
                const val = Number(e.target.value);
                editor?.updateImageFilter(id, 'Contrast', { contrast: val }, val !== 0);
              }}
            />
          </div>
        </div>
      )}
    </aside>
  );
}
