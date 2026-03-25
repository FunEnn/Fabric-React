import * as fabric from 'fabric';
import type { EditorContext } from './EditorContext';
import type { Command } from '../../types';

export class LayerManager {
  private _context: EditorContext;

  constructor(context: EditorContext) {
    this._context = context;
  }

  bringForward(id: string): void {
    this._moveLayer(id, (canvas, obj) => canvas.bringObjectForward(obj));
  }

  sendBackward(id: string): void {
    this._moveLayer(id, (canvas, obj) => canvas.sendObjectBackwards(obj));
  }

  bringToFront(id: string): void {
    this._moveLayer(id, (canvas, obj) => canvas.bringObjectToFront(obj));
  }

  sendToBack(id: string): void {
    this._moveLayer(id, (canvas, obj) => canvas.sendObjectToBack(obj));
  }

  private _moveLayer(id: string, action: (canvas: fabric.Canvas, obj: fabric.FabricObject) => void): void {
    const canvas = this._context.requireCanvas();
    const obj = this._context.findById(id);
    if (!obj) return;

    const oldIndex = canvas.getObjects().indexOf(obj);
    action(canvas, obj);
    const newIndex = canvas.getObjects().indexOf(obj);
    canvas.requestRenderAll();

    if (oldIndex !== newIndex) {
      this._pushLayerCommand(id, oldIndex, newIndex);
    }
  }

  private _pushLayerCommand(id: string, oldIndex: number, newIndex: number): void {
    const canvas = this._context.requireCanvas();
    const cmd: Command = {
      undo: () => {
        const obj = this._context.findById(id);
        if (!obj) return;
        canvas.remove(obj);
        canvas.insertAt(oldIndex, obj);
        canvas.requestRenderAll();
      },
      redo: () => {
        const obj = this._context.findById(id);
        if (!obj) return;
        canvas.remove(obj);
        canvas.insertAt(newIndex, obj);
        canvas.requestRenderAll();
      },
    };
    this._context.history.pushCommand(cmd);
  }
}
