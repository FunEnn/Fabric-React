import * as fabric from 'fabric';
import { generateId } from '../utils';
import type { Command } from '../../types';
import type { EditorContext } from './EditorContext';

export class GroupManager {
  private _context: EditorContext;

  constructor(context: EditorContext) {
    this._context = context;
  }

  group(): void {
    const canvas = this._context.requireCanvas();
    const activeObjects = canvas.getActiveObjects();
    if (activeObjects.length < 2) return;

    // 记录组合前的状态
    const beforeData = activeObjects.map((obj) => ({
      json: obj.toObject(['id' as any]) as any,
      index: canvas.getObjects().indexOf(obj),
    }));

    canvas.discardActiveObject();

    const group = new fabric.Group(activeObjects, {
      id: generateId(),
    } as Partial<fabric.GroupProps>);

    // 先移除散件，再添加组
    for (const obj of activeObjects) {
      canvas.remove(obj);
    }
    canvas.add(group);
    canvas.setActiveObject(group);
    canvas.requestRenderAll();

    const groupId = group.get('id') as string;

    const cmd: Command = {
      undo: () => {
        const g = this._context.findById(groupId);
        if (!g || !(g instanceof fabric.Group)) return;
        canvas.remove(g);
        // 按原始层级顺序恢复散件
        const sorted = [...beforeData].sort((a, b) => a.index - b.index);
        for (const data of sorted) {
          this._context.restoreObject(data.json).then((restored) => {
            canvas.insertAt(data.index, restored);
            canvas.requestRenderAll();
          });
        }
      },
      redo: () => {
        // 重新收集并组合
        const objectsToGroup: fabric.FabricObject[] = [];
        for (const data of beforeData) {
          const id = (data.json as Record<string, unknown>).id as string;
          const obj = this._context.findById(id);
          if (obj) objectsToGroup.push(obj);
        }
        if (objectsToGroup.length < 2) return;
        canvas.discardActiveObject();
        const newGroup = new fabric.Group(objectsToGroup, {
          id: groupId,
        } as Partial<fabric.GroupProps>);
        for (const obj of objectsToGroup) {
          canvas.remove(obj);
        }
        canvas.add(newGroup);
        canvas.setActiveObject(newGroup);
        canvas.requestRenderAll();
      },
    };
    this._context.history.pushCommand(cmd);
  }

  ungroup(): void {
    const canvas = this._context.requireCanvas();
    const active = canvas.getActiveObject();
    if (!active || !(active instanceof fabric.Group)) return;

    const groupId = active.get('id') as string;
    const groupJson = active.toObject(['id' as any]) as any;
    const groupIndex = canvas.getObjects().indexOf(active);

    // 获取组内的对象
    const items = active.removeAll();
    canvas.remove(active);

    // 将散件添加到画布
    for (const item of items) {
      if (!item.get('id')) {
        item.set('id', generateId());
      }
      canvas.add(item);
    }
    canvas.requestRenderAll();

    const itemIds = items.map((item) => item.get('id') as string);

    const cmd: Command = {
      undo: () => {
        // 重新组合
        const objectsToGroup: fabric.FabricObject[] = [];
        for (const id of itemIds) {
          const obj = this._context.findById(id);
          if (obj) objectsToGroup.push(obj);
        }
        canvas.discardActiveObject();
        for (const obj of objectsToGroup) {
          canvas.remove(obj);
        }
        this._context.restoreObject(groupJson).then((restored) => {
          canvas.insertAt(groupIndex, restored);
          canvas.setActiveObject(restored);
          canvas.requestRenderAll();
        });
      },
      redo: () => {
        const g = this._context.findById(groupId);
        if (!g || !(g instanceof fabric.Group)) return;
        const ungroupedItems = g.removeAll();
        canvas.remove(g);
        for (const item of ungroupedItems) {
          if (!item.get('id')) {
            item.set('id', generateId());
          }
          canvas.add(item);
        }
        canvas.requestRenderAll();
      },
    };
    this._context.history.pushCommand(cmd);
  }
}
