import { openDB, IDBPDatabase } from 'idb';
import { fieldApi } from './api';

export interface QueuedAction {
  client_uuid: string;
  type: 'acknowledge' | 'status' | 'resolve';
  work_order_id: string;
  payload: Record<string, unknown>;
  at: string;
}

const DB_NAME = 'aquabaseline-field-offline';
const STORE_NAME = 'pending_actions';

async function getDb(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'client_uuid' });
      }
    },
  });
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `uuid-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export async function enqueueAction(
  type: QueuedAction['type'],
  workOrderId: string,
  payload: Record<string, unknown>
): Promise<QueuedAction> {
  const action: QueuedAction = {
    client_uuid: generateUuid(),
    type,
    work_order_id: workOrderId,
    payload,
    at: new Date().toISOString(),
  };
  const db = await getDb();
  await db.put(STORE_NAME, action);
  return action;
}

export async function getPendingActions(): Promise<QueuedAction[]> {
  const db = await getDb();
  const all = await db.getAll(STORE_NAME);
  return all.sort((a, b) => a.at.localeCompare(b.at));
}

export async function flushOfflineQueue(): Promise<number> {
  const pending = await getPendingActions();
  if (pending.length === 0) return 0;
  await fieldApi.syncOffline(pending);
  const db = await getDb();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  for (const act of pending) await tx.store.delete(act.client_uuid);
  await tx.done;
  return pending.length;
}

