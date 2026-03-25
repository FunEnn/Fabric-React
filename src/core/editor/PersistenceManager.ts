import { debounce } from '../utils';
import type { EditorContext } from './EditorContext';

const STORAGE_KEY = 'fabric_react_editor_data';

export class PersistenceManager {
  private _context: EditorContext;
  private _debouncedSave: (...args: any[]) => void;

  constructor(context: EditorContext) {
    this._context = context;
    // 初始化防抖化的保存函数
    this._debouncedSave = debounce(() => {
      this.performSave();
    }, 1000);
  }

  /**
   * 触发保存操作（使用封装好的防抖函数）
   */
  save(): void {
    this._debouncedSave();
  }

  /**
   * 立即保存当前画布状态
   */
  performSave(): void {
    try {
      const json = this._context.exportToJSON();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(json));
      console.log('Canvas state saved to local storage.');
    } catch (error) {
      console.error('Failed to save canvas state:', error);
    }
  }

  /**
   * 从本地缓存加载状态
   */
  async loadFromLocal(): Promise<boolean> {
    try {
      const savedData = localStorage.getItem(STORAGE_KEY);
      if (!savedData) return false;

      const json = JSON.parse(savedData);
      await this._context.importFromJSON(json);
      console.log('Canvas state restored from local storage.');
      return true;
    } catch (error) {
      console.error('Failed to load canvas state:', error);
      return false;
    }
  }

  /**
   * 清除本地缓存
   */
  clear(): void {
    localStorage.removeItem(STORAGE_KEY);
  }
}
