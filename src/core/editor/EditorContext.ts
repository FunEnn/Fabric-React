import * as fabric from 'fabric';
import { HistoryManager } from '../HistoryManager';
import type { HistorySyncManager } from './HistorySyncManager';
import type { ElementManager } from './ElementManager';
import type { GroupManager } from './GroupManager';
import type { LayerManager } from './LayerManager';
import type { EventManager } from './EventManager';
import type { ExportManager } from './ExportManager';

export interface EditorContext {
  get canvas(): fabric.Canvas | null;
  get history(): HistoryManager;
  requireCanvas(): fabric.Canvas;

  findById(id: string): fabric.FabricObject | undefined;
  restoreObject(json: any): Promise<fabric.FabricObject>;
  fireElementChange(): void;
  fireSelectionChange(ids: string[]): void;

  get historySync(): HistorySyncManager;
  get elementManager(): ElementManager;
  get groupManager(): GroupManager;
  get layerManager(): LayerManager;
  get eventManager(): EventManager;
  get exportManager(): ExportManager;

  undo(): void;
  redo(): void;

  exportToJSON(): object;
  importFromJSON(json: string | object): Promise<void>;
}
