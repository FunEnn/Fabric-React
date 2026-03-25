import * as fabric from 'fabric';
import { MacroCommand } from '../HistoryManager';
import type { Command } from '../../types';
import type { EditorContext } from './EditorContext';

export class HistorySyncManager {
  private _context: EditorContext;

  private _beforeStates: Map<string, Record<string, unknown>> = new Map();
  private _updateTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();
  private _updatePrevStates: Map<string, Record<string, unknown>> = new Map();

  constructor(context: EditorContext) {
    this._context = context;
  }

  flushDebouncedUpdates(): void {
    for (const id of this._updateTimers.keys()) {
      clearTimeout(this._updateTimers.get(id)!);
      this.commitDebouncedUpdate(id);
    }
  }

  scheduleDebouncedUpdate(id: string, prevStateDelta: Record<string, unknown>): void {
    if (!this._updatePrevStates.has(id)) {
      this._updatePrevStates.set(id, {});
    }
    const prevState = this._updatePrevStates.get(id)!;
    for (const [key, value] of Object.entries(prevStateDelta)) {
      if (!(key in prevState)) { // 仅记录本轮连续修改开端的初态
        prevState[key] = value;
      }
    }

    if (this._updateTimers.has(id)) {
      clearTimeout(this._updateTimers.get(id)!);
    }

    this._updateTimers.set(id, setTimeout(() => {
      this.commitDebouncedUpdate(id);
    }, 400));
  }

  commitDebouncedUpdate(id: string): void {
    const target = this._context.findById(id);
    const finalPrevState = this._updatePrevStates.get(id);
    this._updateTimers.delete(id);
    this._updatePrevStates.delete(id);

    if (!target || !finalPrevState) return;

    const finalNextState: Record<string, unknown> = {};
    for (const key of Object.keys(finalPrevState)) {
      finalNextState[key] = target.get(key as keyof fabric.FabricObject);
    }

    const canvas = this._context.requireCanvas();
    const cmd: Command = {
      undo: () => {
        const t = this._context.findById(id);
        if (t) {
          t.set(finalPrevState as Partial<fabric.FabricObject>);
          t.setCoords();
          canvas.requestRenderAll();
        }
      },
      redo: () => {
        const t = this._context.findById(id);
        if (t) {
          t.set(finalNextState as Partial<fabric.FabricObject>);
          t.setCoords();
          canvas.requestRenderAll();
        }
      },
    };
    this._context.history.pushCommand(cmd);
  }

  captureBeforeStates(): void {
    const canvas = this._context.canvas;
    if (!canvas) return;
    this._beforeStates.clear();
    const activeObjects = canvas.getActiveObjects();
    for (const obj of activeObjects) {
      const id = obj.get('id') as string;
      if (id) {
        this._beforeStates.set(id, {
          left: obj.get('left'),
          top: obj.get('top'),
          scaleX: obj.get('scaleX'),
          scaleY: obj.get('scaleY'),
          angle: obj.get('angle'),
          skewX: obj.get('skewX'),
          skewY: obj.get('skewY'),
        });
      }
    }
  }

  onObjectModified(e: any): void {
    if (this._context.history.isProcessing) return;

    const canvas = this._context.requireCanvas();
    const modifiedObjects = e.target instanceof fabric.ActiveSelection
      ? e.target.getObjects()
      : [e.target];

    const commands: Command[] = [];

    for (const obj of modifiedObjects) {
      const id = obj.get('id') as string;
      if (!id) continue;

      const before = this._beforeStates.get(id);
      if (!before) continue;

      const after: Record<string, unknown> = {
        left: obj.get('left'),
        top: obj.get('top'),
        scaleX: obj.get('scaleX'),
        scaleY: obj.get('scaleY'),
        angle: obj.get('angle'),
        skewX: obj.get('skewX'),
        skewY: obj.get('skewY'),
      };

      const prevState = { ...before };
      const nextState = { ...after };

      commands.push({
        undo: () => {
          const target = this._context.findById(id);
          if (target) {
            target.set(prevState as Partial<fabric.FabricObject>);
            target.setCoords();
            canvas.requestRenderAll();
          }
        },
        redo: () => {
          const target = this._context.findById(id);
          if (target) {
            target.set(nextState as Partial<fabric.FabricObject>);
            target.setCoords();
            canvas.requestRenderAll();
          }
        },
      });
    }

    if (commands.length === 1) {
      this._context.history.pushCommand(commands[0]);
    } else if (commands.length > 1) {
      this._context.history.pushCommand(new MacroCommand(commands));
    }

    this._beforeStates.clear();
    this._context.fireElementChange();
  }

  onPathCreated(path: fabric.Path): void {
    if (this._context.history.isProcessing) return;

    const canvas = this._context.requireCanvas();
    const id = path.get('id') as string;
    const json = path.toObject(['id' as any]) as any;

    const cmd: Command = {
      undo: () => {
        const target = this._context.findById(id);
        if (target) {
          canvas.remove(target);
          canvas.requestRenderAll();
          this._context.fireElementChange();
        }
      },
      redo: () => {
        fabric.util.enlivenObjects([json]).then((objs) => {
          canvas.add(objs[0] as fabric.FabricObject);
          canvas.requestRenderAll();
          this._context.fireElementChange();
        });
      },
    };

    this._context.history.pushCommand(cmd);
    this._context.fireElementChange();
  }
}
