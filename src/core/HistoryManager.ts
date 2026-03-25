import type { Command, HistoryChangeCallback } from '../types';

/** 最大撤销步数 */
const MAX_UNDO_STEPS = 50;

/**
 * 宏命令 — 将多个子命令打包为一个原子操作
 * 用于多选批量操作场景，撤销时整体回退
 */
export class MacroCommand implements Command {
  private _commands: Command[];

  constructor(commands: Command[]) {
    this._commands = commands;
  }

  undo(): void {
    // 逆序撤销所有子命令
    for (let i = this._commands.length - 1; i >= 0; i--) {
      this._commands[i].undo();
    }
  }

  redo(): void {
    // 正序重做所有子命令
    for (const cmd of this._commands) {
      cmd.redo();
    }
  }
}

/**
 * 历史管理器 — 基于命令模式的 Undo/Redo 管理
 *
 * 核心机制：
 * 1. 防死循环锁：_isProcessing 阻断 undo/redo 执行期间事件钩子的二次入栈
 * 2. 栈深度限制：undoStack 最多 MAX_UNDO_STEPS 步
 * 3. 新操作清空 redoStack
 */
export class HistoryManager {
  private _undoStack: Command[] = [];
  private _redoStack: Command[] = [];

  /** 防死循环锁 — undo/redo 执行期间为 true，阻止事件钩子推入新命令 */
  private _isProcessing = false;

  /** 状态变化通知回调 */
  private _onChange: HistoryChangeCallback | null = null;

  /** 设置状态变化回调（通常连接到 Zustand Store） */
  setOnChange(callback: HistoryChangeCallback): void {
    this._onChange = callback;
  }

  /** 是否正在执行 undo/redo（外部可读，用于判断是否应跳过命令记录） */
  get isProcessing(): boolean {
    return this._isProcessing;
  }

  get canUndo(): boolean {
    return this._undoStack.length > 0;
  }

  get canRedo(): boolean {
    return this._redoStack.length > 0;
  }

  /**
   * 推入新命令
   * - 如果正在执行 undo/redo，直接忽略（防死循环）
   * - 新操作会清空 redoStack
   * - 超过最大步数时丢弃最早的命令
   */
  pushCommand(cmd: Command): void {
    if (this._isProcessing) return;

    this._undoStack.push(cmd);
    this._redoStack = [];

    // 超过最大步数，丢弃最早的命令
    if (this._undoStack.length > MAX_UNDO_STEPS) {
      this._undoStack.shift();
    }

    this._notifyChange();
  }

  /** 撤销上一步操作 */
  undo(): void {
    if (!this.canUndo) return;

    this._isProcessing = true;
    try {
      const cmd = this._undoStack.pop()!;
      cmd.undo();
      this._redoStack.push(cmd);
    } finally {
      this._isProcessing = false;
    }

    this._notifyChange();
  }

  /** 重做上一步操作 */
  redo(): void {
    if (!this.canRedo) return;

    this._isProcessing = true;
    try {
      const cmd = this._redoStack.pop()!;
      cmd.redo();
      this._undoStack.push(cmd);
    } finally {
      this._isProcessing = false;
    }

    this._notifyChange();
  }

  /** 清空所有历史记录 */
  clear(): void {
    this._undoStack = [];
    this._redoStack = [];
    this._notifyChange();
  }

  /** 通知状态变化 */
  private _notifyChange(): void {
    this._onChange?.(this.canUndo, this.canRedo);
  }
}
