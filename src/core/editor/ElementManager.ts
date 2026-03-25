import * as fabric from 'fabric';
import { MacroCommand } from '../HistoryManager';
import { generateId } from '../utils';
import type { Command, AddElementOptions } from '../../types';
import type { EditorContext } from './EditorContext';

export class ElementManager {
  private _context: EditorContext;

  constructor(context: EditorContext) {
    this._context = context;
  }

  async addElement(options: AddElementOptions): Promise<void> {
    const canvas = this._context.requireCanvas();

    let obj: fabric.FabricObject;
    if (options.type === 'image' && options.url) {
      obj = await fabric.FabricImage.fromURL(options.url);
      const id = generateId();

      let scale = 1;
      const maxWidth = canvas.width ? canvas.width * 0.8 : 800;
      const maxHeight = canvas.height ? canvas.height * 0.8 : 600;
      if (obj.width && obj.height) {
        if (obj.width > maxWidth || obj.height > maxHeight) {
          scale = Math.min(maxWidth / obj.width, maxHeight / obj.height);
        }
      }

      obj.set({
        id,
        left: options.left ?? 100,
        top: options.top ?? 100,
        scaleX: scale,
        scaleY: scale,
      });
    } else {
      obj = this._createFabricObject(options);
    }

    canvas.add(obj);
    canvas.setActiveObject(obj);
    canvas.requestRenderAll();
    this._context.fireElementChange();

    const id = obj.get('id') as string;
    const json = obj.toObject(['id' as any]) as any;
    const cmd: Command = {
      undo: () => {
        const target = this._context.findById(id);
        if (target) {
          canvas.remove(target);
          canvas.requestRenderAll();
        }
      },
      redo: () => {
        this._context.restoreObject(json).then((restored) => {
          canvas.add(restored);
          canvas.requestRenderAll();
        });
      },
    };
    this._context.history.pushCommand(cmd);
  }

  removeElement(id: string): void {
    const canvas = this._context.requireCanvas();
    const obj = this._context.findById(id);
    if (!obj) return;

    const json = obj.toObject(['id' as any]) as any;
    const index = canvas.getObjects().indexOf(obj);

    canvas.remove(obj);
    canvas.requestRenderAll();
    this._context.fireElementChange();

    const cmd: Command = {
      undo: () => {
        this._context.restoreObject(json).then((restored) => {
          canvas.insertAt(index, restored);
          canvas.requestRenderAll();
        });
      },
      redo: () => {
        const target = this._context.findById(id);
        if (target) {
          canvas.remove(target);
          canvas.requestRenderAll();
        }
      },
    };
    this._context.history.pushCommand(cmd);
  }

  removeSelected(): void {
    const canvas = this._context.requireCanvas();
    const activeObjects = canvas.getActiveObjects();
    if (activeObjects.length === 0) return;

    if (activeObjects.length === 1) {
      const id = activeObjects[0].get('id') as string;
      this.removeElement(id);
      canvas.discardActiveObject();
      return;
    }

    const commands: Command[] = [];
    const objectsData = activeObjects.map((obj) => ({
      json: obj.toObject(['id' as any]) as any,
      id: obj.get('id') as string,
      index: canvas.getObjects().indexOf(obj),
    }));

    canvas.discardActiveObject();
    for (const obj of activeObjects) {
      canvas.remove(obj);
    }
    canvas.requestRenderAll();
    this._context.fireElementChange();

    for (const data of objectsData) {
      const cmd: Command = {
        undo: () => {
          this._context.restoreObject(data.json).then((restored) => {
            canvas.insertAt(data.index, restored);
            canvas.requestRenderAll();
          });
        },
        redo: () => {
          const target = this._context.findById(data.id);
          if (target) {
            canvas.remove(target);
            canvas.requestRenderAll();
          }
        },
      };
      commands.push(cmd);
    }
    this._context.history.pushCommand(new MacroCommand(commands));
  }

  updateElement(id: string, props: Record<string, unknown>): void {
    const canvas = this._context.requireCanvas();
    const obj = this._context.findById(id);
    if (!obj) return;

    const prevStateDelta: Record<string, unknown> = {};
    for (const key of Object.keys(props)) {
      prevStateDelta[key] = obj.get(key as keyof fabric.FabricObject);
    }

    obj.set(props as Partial<fabric.FabricObject>);
    obj.setCoords();
    canvas.requestRenderAll();
    this._context.fireElementChange();

    this._context.historySync.scheduleDebouncedUpdate(id, prevStateDelta);
  }

  updateImageFilter(id: string, filterType: string, options: Record<string, unknown> | null, enabled: boolean): void {
    const canvas = this._context.requireCanvas();
    const obj = this._context.findById(id) as any;
    if (!obj || obj.type !== 'image') return;

    if (!obj.filters) obj.filters = [];

    const prevStateDelta = {
      filters: obj.filters.map((f: any) => f.toObject()),
    };

    let filterIndex = obj.filters.findIndex((f: any) => f.type === filterType);

    if (!enabled) {
      if (filterIndex > -1) {
        obj.filters.splice(filterIndex, 1);
      }
    } else {
      if (filterIndex === -1) {
        const FilterClass = (fabric as any).filters[filterType];
        if (FilterClass) {
          obj.filters.push(new FilterClass(options || {}));
        }
      } else {
        const existingFilter = obj.filters[filterIndex];
        if (options) {
          Object.assign(existingFilter, options);
        }
      }
    }

    obj.applyFilters();
    canvas.requestRenderAll();
    this._context.fireElementChange();

    // Fabric v7 automatically saves serializable filters during toObject
    this._context.historySync.scheduleDebouncedUpdate(id, prevStateDelta);
  }

  updateElementAngle(id: string, angle: number): void {
    const canvas = this._context.requireCanvas();
    const obj = this._context.findById(id);
    if (!obj) return;

    const prevStateDelta = {
      angle: obj.get('angle'),
      left: obj.get('left'),
      top: obj.get('top'),
    };

    const center = obj.getCenterPoint();
    obj.set('angle', angle);
    obj.setPositionByOrigin(center, 'center', 'center');
    obj.setCoords();
    canvas.requestRenderAll();
    this._context.fireElementChange();

    this._context.historySync.scheduleDebouncedUpdate(id, prevStateDelta);
  }

  selectAll(): void {
    const canvas = this._context.requireCanvas();
    const objects = canvas.getObjects();
    if (objects.length === 0) return;

    canvas.discardActiveObject();
    const selection = new fabric.ActiveSelection(objects, { canvas });
    canvas.setActiveObject(selection);
    canvas.requestRenderAll();
  }

  private _createFabricObject(options: AddElementOptions): fabric.FabricObject {
    const id = generateId();
    const baseProps: Record<string, any> = {
      id,
      left: options.left ?? 100,
      top: options.top ?? 100,
      fill: options.fill ?? '#4A90D9',
    };
    if (options.stroke !== undefined) baseProps.stroke = options.stroke;
    if (options.strokeWidth !== undefined) baseProps.strokeWidth = options.strokeWidth;

    switch (options.type) {
      case 'rect':
        return new fabric.Rect({
          ...baseProps,
          width: options.width ?? 120,
          height: options.height ?? 80,
          rx: 4,
          ry: 4,
        });
      case 'circle':
        return new fabric.Circle({
          ...baseProps,
          radius: options.radius ?? 50,
        });
      case 'triangle':
        return new fabric.Triangle({
          ...baseProps,
          width: options.width ?? 100,
          height: options.height ?? 100,
        });
      case 'text':
        return new fabric.IText(options.text ?? '双击编辑', {
          ...baseProps,
          fontSize: options.fontSize ?? 24,
          fill: options.fill ?? '#333333',
        });
      case 'ellipse':
        return new fabric.Ellipse({
          ...baseProps,
          rx: options.rx ?? 80,
          ry: options.ry ?? 40,
        });
      case 'polygon':
        const defaultPoints = [
          { x: 50, y: 0 },
          { x: 100, y: 25 },
          { x: 100, y: 75 },
          { x: 50, y: 100 },
          { x: 0, y: 75 },
          { x: 0, y: 25 },
        ];
        return new fabric.Polygon(options.points ?? defaultPoints, {
          ...baseProps,
        });
      case 'line':
        return new fabric.Line(
          [
            options.x1 ?? 0,
            options.y1 ?? 0,
            options.x2 ?? 100,
            options.y2 ?? 100,
          ],
          {
            ...baseProps,
            fill: undefined,
            stroke: options.stroke ?? '#4A90D9',
            strokeWidth: options.strokeWidth ?? 2,
          }
        );
      default:
        throw new Error(`不支持的元素类型: ${options.type}`);
    }
  }
}
