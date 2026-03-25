import type { EditorContext } from './EditorContext';
import type { ExportOptions } from '../../types';

export class ExportManager {
  private _context: EditorContext;

  constructor(context: EditorContext) {
    this._context = context;
  }

  exportToImage(options?: ExportOptions): string {
    const canvas = this._context.requireCanvas();
    
    // 如果想要只截取核心工作区，可以在这里指定 left: 0, top: 0, width: 1000, height: 1000
    // 目前默认导出当前选区或全画板，支持通过 multiplier 放缩分辨率
    return canvas.toDataURL({
      format: options?.format || 'png',
      quality: options?.quality || 1,
      multiplier: options?.multiplier || 1,
    });
  }

  exportToSVG(): string {
    const canvas = this._context.requireCanvas();
    return canvas.toSVG();
  }

  exportToJSON(): object {
    const canvas = this._context.requireCanvas();
    // 默认包含常见的自定义属性，如 id 等（Fabric v7 可能不需要，但显示声明比较安全）
    return canvas.toObject(['id', 'radius', 'rx', 'ry']);
  }

  async importFromJSON(json: string | object): Promise<void> {
    const canvas = this._context.requireCanvas();
    await canvas.loadFromJSON(json);
    canvas.requestRenderAll();
    // 导入新文件后，清空历史记录并重置选中状态
    this._context.history.clear();
    this._context.fireSelectionChange([]);
    this._context.fireElementChange();
  }
}
