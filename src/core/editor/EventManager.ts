import type { EditorContext } from './EditorContext';
import { generateId } from '../utils';

export class EventManager {
  private _context: EditorContext;

  constructor(context: EditorContext) {
    this._context = context;
  }

  bindEvents(): void {
    const canvas = this._context.requireCanvas();

    let isDragging = false;
    let lastPosX = 0;
    let lastPosY = 0;

    const limitPan = () => {
      const vpt = canvas.viewportTransform;
      if (!vpt) return;
      const zoom = canvas.getZoom();
      const canvasWidth = canvas.width || 800;
      const canvasHeight = canvas.height || 600;

      // 1000x 1000 虚拟画板大小
      const WORK_WIDTH = 1000;
      const WORK_HEIGHT = 1000;

      if (zoom < (canvasWidth / WORK_WIDTH)) {
        vpt[4] = (canvasWidth / 2) - (WORK_WIDTH * zoom) / 2;
        vpt[5] = (canvasHeight / 2) - (WORK_HEIGHT * zoom) / 2;
      } else {
        if (vpt[4] >= 0) {
          vpt[4] = 0;
        } else if (vpt[4] < canvasWidth - WORK_WIDTH * zoom) {
          vpt[4] = canvasWidth - WORK_WIDTH * zoom;
        }

        if (vpt[5] >= 0) {
          vpt[5] = 0;
        } else if (vpt[5] < canvasHeight - WORK_HEIGHT * zoom) {
          vpt[5] = canvasHeight - WORK_HEIGHT * zoom;
        }
      }
    };

    // 缩放 (Zoom)
    canvas.on('mouse:wheel', (opt) => {
      const delta = opt.e.deltaY;
      let zoom = canvas.getZoom();
      zoom *= 0.999 ** delta;
      if (zoom > 20) zoom = 20;
      if (zoom < 0.05) zoom = 0.05;

      canvas.zoomToPoint({ x: opt.e.offsetX, y: opt.e.offsetY } as any, zoom);
      limitPan();
      canvas.requestRenderAll();

      opt.e.preventDefault();
      opt.e.stopPropagation();
    });

    const getClientPosition = (e: Event | any) => {
      if ('touches' in e) {
        const touchEvent = e as TouchEvent;
        if (touchEvent.touches && touchEvent.touches.length > 0) {
          return { x: touchEvent.touches[0].clientX, y: touchEvent.touches[0].clientY };
        }
        if (touchEvent.changedTouches && touchEvent.changedTouches.length > 0) {
          return { x: touchEvent.changedTouches[0].clientX, y: touchEvent.changedTouches[0].clientY };
        }
      }
      return { x: (e as MouseEvent).clientX, y: (e as MouseEvent).clientY };
    };

    // 开始平移 (Pan) / 缓存修改前状态
    canvas.on('mouse:down', (opt) => {
      const evt = opt.e;
      if (evt.altKey === true) {
        isDragging = true;
        canvas.selection = false;
        canvas.setCursor('grabbing');
        const pos = getClientPosition(evt);
        lastPosX = pos.x;
        lastPosY = pos.y;
      } else {
        this._context.historySync.captureBeforeStates();
      }
    });

    // 平移中
    canvas.on('mouse:move', (opt) => {
      if (isDragging) {
        const e = opt.e;
        const vpt = canvas.viewportTransform;
        const pos = getClientPosition(e);
        if (vpt) {
          vpt[4] += pos.x - lastPosX;
          vpt[5] += pos.y - lastPosY;
          limitPan();
          canvas.requestRenderAll();
        }
        lastPosX = pos.x;
        lastPosY = pos.y;
      }
    });

    // 停止平移
    canvas.on('mouse:up', (opt) => {
      if (isDragging) {
        if (canvas.viewportTransform) {
          canvas.setViewportTransform(canvas.viewportTransform);
        }
        isDragging = false;
        canvas.selection = true;
        canvas.setCursor('default');
      }
    });

    // object:modified 终态捕获
    canvas.on('object:modified', (e) => {
      this._context.historySync.onObjectModified(e);
    });

    // 自由绘制捕获
    canvas.on('path:created', (e: any) => {
      const path = e.path;
      if (!path.get('id')) {
        path.set('id', generateId());
      }
      this._context.historySync.onPathCreated(path);
    });

    // 选中状态同步
    const syncSelection = () => {
      const ids = canvas.getActiveObjects().map((obj) => obj.get('id') as string).filter(Boolean);
      this._context.fireSelectionChange(ids);
    };

    canvas.on('selection:created', syncSelection);
    canvas.on('selection:updated', syncSelection);
    canvas.on('selection:cleared', () => {
      this._context.fireSelectionChange([]);
    });
  }

  bindKeyboard(): () => void {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && !e.shiftKey && e.key === 'z') {
        e.preventDefault();
        this._context.undo();
      }
      if ((e.ctrlKey && e.shiftKey && e.key === 'z') || (e.ctrlKey && e.key === 'y')) {
        e.preventDefault();
        this._context.redo();
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
        e.preventDefault();
        this._context.elementManager.removeSelected();
      }
      if (e.ctrlKey && e.key === 'a') {
        if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
        e.preventDefault();
        this._context.elementManager.selectAll();
      }
      if (e.ctrlKey && !e.shiftKey && e.key === 'g') {
        e.preventDefault();
        this._context.groupManager.group();
      }
      if (e.ctrlKey && e.shiftKey && e.key === 'g') {
        e.preventDefault();
        this._context.groupManager.ungroup();
      }
    };

    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }
}
