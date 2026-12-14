import "server-only";
import { EventEmitter } from "node:events";

export interface WorkspaceEvent {
  type: string;
  repoId: string | null;
  userId: string | null;
  at: string;
}

const g = globalThis as unknown as { __renvEventBus?: EventEmitter };

function getBus(): EventEmitter {
  if (!g.__renvEventBus) {
    const bus = new EventEmitter();
    bus.setMaxListeners(100);
    g.__renvEventBus = bus;
  }
  return g.__renvEventBus;
}

/** Broadcast metadata-only workspace mutation events to connected SSE streams. */
export function emitWorkspaceEvent(
  ev: Omit<WorkspaceEvent, "at">
): void {
  const payload: WorkspaceEvent = {
    ...ev,
    at: new Date().toISOString(),
  };
  getBus().emit("workspace", payload);
}

export function subscribeWorkspaceEvents(
  listener: (ev: WorkspaceEvent) => void
): () => void {
  const bus = getBus();
  bus.on("workspace", listener);
  return () => {
    bus.off("workspace", listener);
  };
}
