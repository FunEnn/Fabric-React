import * as fabric from 'fabric';
import { HistoryManager } from '../HistoryManager';
import type { AddElementOptions } from '../../types';
import type { EditorContext } from './EditorContext';
import { ElementManager } from './ElementManager';
import { LayerManager } from './LayerManager';
import { GroupManager } from './GroupManager';
import { EventManager } from './EventManager';
import { HistorySyncManager } from './HistorySyncManager';
import { ExportManager } from './ExportManager';
import { PersistenceManager } from './PersistenceManager';
import type { ExportOptions } from '../../types';

/**
 * 画布编辑器核心类 (Facade)
 * 
 * 现已重构为内部拆分多个 Manager，该类保留原 API 暴露并向内部转发。
 */
export class CanvasEditor implements EditorContext {
  private _canvas: fabric.Canvas | null = null;
  private _history: HistoryManager;

  private _elementManager: ElementManager;
  private _layerManager: LayerManager;
  private _groupManager: GroupManager;
  private _eventManager: EventManager;
  private _historySync: HistorySyncManager;
  private _exportManager: ExportManager;
  private _persistenceManager: PersistenceManager;

  private _onSelectionChange: ((ids: string[]) => void) | null = null;
  private _onElementChange: (() => void) | null = null;

  constructor() {
    this._history = new HistoryManager();
    this._elementManager = new ElementManager(this);
    this._layerManager = new LayerManager(this);
    this._groupManager = new GroupManager(this);
    this._eventManager = new EventManager(this);
    this._historySync = new HistorySyncManager(this);
    this._exportManager = new ExportManager(this);
    this._persistenceManager = new PersistenceManager(this);
  }

  get canvas(): fabric.Canvas | null {
    return this._canvas;
  }

  get history(): HistoryManager {
    return this._history;
  }

  get historySync(): HistorySyncManager {
    return this._historySync;
  }

  get elementManager(): ElementManager {
    return this._elementManager;
  }

  get layerManager(): LayerManager {
    return this._layerManager;
  }

  get groupManager(): GroupManager {
    return this._groupManager;
  }

  get eventManager(): EventManager {
    return this._eventManager;
  }

  get exportManager(): ExportManager {
    return this._exportManager;
  }

  get persistenceManager(): PersistenceManager {
    return this._persistenceManager;
  }

  requireCanvas(): fabric.Canvas {
    if (!this._canvas) throw new Error('CanvasEditor: 画布未初始化');
    return this._canvas;
  }

  findById(id: string): fabric.FabricObject | undefined {
    return this._canvas?.getObjects().find((obj) => obj.get('id') === id);
  }

  async restoreObject(json: any): Promise<fabric.FabricObject> {
    const objs = await fabric.util.enlivenObjects([json]);
    return objs[0] as fabric.FabricObject;
  }

  fireElementChange(): void {
    this._onElementChange?.();
    this._persistenceManager.save();
  }

  fireSelectionChange(ids: string[]): void {
    this._onSelectionChange?.(ids);
  }

  init(canvasEl: HTMLCanvasElement, width: number, height: number): void {
    this._canvas = new fabric.Canvas(canvasEl, {
      width,
      height,
      selection: true,
    });

    // 绘制画板白底边界
    this._canvas.on('before:render', (opt) => {
      if (!this._canvas) return;
      const ctx = opt.ctx;
      ctx.save();
      const vpt = this._canvas.viewportTransform;
      if (vpt) {
        ctx.transform(vpt[0], vpt[1], vpt[2], vpt[3], vpt[4], vpt[5]);
      }
      ctx.fillStyle = '#ffffff';

      // 设定的核心工作区大小 (WORK_WIDTH x WORK_HEIGHT)
      ctx.fillRect(0, 0, 1000, 1000);

      // 画边框
      ctx.strokeRect(0, 0, 1000, 1000);

      ctx.restore();
    });

    this._canvas.freeDrawingBrush = new fabric.PencilBrush(this._canvas);
    this._canvas.freeDrawingBrush.color = '#000000';
    this._canvas.freeDrawingBrush.width = 5;
    this._eventManager.bindEvents();
  }

  dispose(): void {
    this._canvas?.dispose();
    this._canvas = null;
    this._history.clear();
  }

  setOnSelectionChange(callback: (ids: string[]) => void): void {
    this._onSelectionChange = callback;
  }

  setOnElementChange(callback: () => void): void {
    this._onElementChange = callback;
  }

  async addElement(options: AddElementOptions): Promise<void> {
    await this._elementManager.addElement(options);
  }

  removeElement(id: string): void {
    this._elementManager.removeElement(id);
  }

  removeSelected(): void {
    this._elementManager.removeSelected();
  }

  updateElement(id: string, props: Record<string, unknown>): void {
    this._elementManager.updateElement(id, props);
  }

  updateImageFilter(id: string, filterType: string, options: Record<string, unknown> | null, enabled: boolean): void {
    this._elementManager.updateImageFilter(id, filterType, options, enabled);
  }

  updateElementAngle(id: string, angle: number): void {
    this._elementManager.updateElementAngle(id, angle);
  }

  bringForward(id: string): void {
    this._layerManager.bringForward(id);
  }

  sendBackward(id: string): void {
    this._layerManager.sendBackward(id);
  }

  bringToFront(id: string): void {
    this._layerManager.bringToFront(id);
  }

  sendToBack(id: string): void {
    this._layerManager.sendToBack(id);
  }

  group(): void {
    this._groupManager.group();
  }

  ungroup(): void {
    this._groupManager.ungroup();
  }

  bindKeyboard(): () => void {
    return this._eventManager.bindKeyboard();
  }

  getSelectedIds(): string[] {
    if (!this._canvas) return [];
    return this._canvas.getActiveObjects().map((obj) => obj.get('id') as string).filter(Boolean);
  }

  getAllElements(): { id: string; type: string }[] {
    if (!this._canvas) return [];
    return this._canvas.getObjects().map((obj) => ({
      id: obj.get('id') as string,
      type: obj.get('type') as string,
    }));
  }

  selectElement(id: string): void {
    if (!this._canvas) return;
    const obj = this.findById(id);
    if (obj) {
      this._canvas.discardActiveObject();
      this._canvas.setActiveObject(obj);
      this._canvas.requestRenderAll();
    }
  }

  setDrawingMode(enabled: boolean): void {
    if (!this._canvas) return;
    this._canvas.isDrawingMode = enabled;
  }

  getBrushColor(): string {
    if (!this._canvas || !this._canvas.freeDrawingBrush) return '#000000';
    return this._canvas.freeDrawingBrush.color || '#000000';
  }

  setBrushColor(color: string): void {
    if (!this._canvas || !this._canvas.freeDrawingBrush) return;
    this._canvas.freeDrawingBrush.color = color;
    this.fireElementChange();
  }

  getBrushWidth(): number {
    if (!this._canvas || !this._canvas.freeDrawingBrush) return 5;
    return this._canvas.freeDrawingBrush.width || 5;
  }

  setBrushWidth(width: number): void {
    if (!this._canvas || !this._canvas.freeDrawingBrush) return;
    this._canvas.freeDrawingBrush.width = width;
    this.fireElementChange();
  }

  getElementProps(id: string): Record<string, unknown> | null {
    const obj = this.findById(id);
    if (!obj) return null;

    let activeFilters: Record<string, any> = {};
    if (obj.get('type') === 'image' && (obj as any).filters) {
      (obj as any).filters.forEach((f: any) => {
        activeFilters[f.type] = { ...f };
      });
    }

    return {
      id: obj.get('id'),
      type: obj.get('type'),
      left: Math.round(obj.get('left') ?? 0),
      top: Math.round(obj.get('top') ?? 0),
      width: Math.round((obj.get('width') ?? 0) * (obj.get('scaleX') ?? 1)),
      height: Math.round((obj.get('height') ?? 0) * (obj.get('scaleY') ?? 1)),
      fill: obj.get('fill'),
      opacity: obj.get('opacity'),
      angle: Math.round(obj.get('angle') ?? 0),
      filters: activeFilters,
    };
  }

  undo(): void {
    this._historySync.flushDebouncedUpdates();
    this._history.undo();
    this._canvas?.requestRenderAll();
    this.fireElementChange();
  }

  redo(): void {
    this._historySync.flushDebouncedUpdates();
    this._history.redo();
    this._canvas?.requestRenderAll();
    this.fireElementChange();
  }

  exportToImage(options?: ExportOptions): string {
    return this._exportManager.exportToImage(options);
  }

  exportToSVG(): string {
    return this._exportManager.exportToSVG();
  }

  exportToJSON(): object {
    return this._exportManager.exportToJSON();
  }

  async importFromJSON(json: string | object): Promise<void> {
    return this._exportManager.importFromJSON(json);
  }

  async loadFromLocal(): Promise<boolean> {
    return this._persistenceManager.loadFromLocal();
  }
}
