import type { StorageKind } from '../core/storage';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error' | 'cleared';

export interface SaveState {
  status: SaveStatus;
  savedAt?: string;
  kind?: StorageKind;
}
