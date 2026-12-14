"use client";

import { useEffect, useRef, useState } from "react";

interface LiveSyncOptions {
  repoId?: string;
  enabled?: boolean;
  onSync: () => void | Promise<void>;
}

/**
 * Subscribe to real-time SSE workspace events and revalidate whenever the
 * browser tab regains focus, debounced so multi-variable CLI pushes trigger
 * one smooth refetch.
 */
export function useLiveSync({
  repoId,
  enabled = true,
  onSync,
}: LiveSyncOptions): { live: boolean } {
  const [live, setLive] = useState(false);
  const onSyncRef = useRef(onSync);

  useEffect(() => {
    onSyncRef.current = onSync;
  }, [onSync]);

  useEffect(() => {
    if (!enabled) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const scheduleSync = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        void onSyncRef.current();
      }, 180);
    };

    const url = repoId
      ? `/api/events?repoId=${encodeURIComponent(repoId)}`
      : "/api/events";
    const es = new EventSource(url);

    es.onopen = () => {
      setLive(true);
    };
    es.onerror = () => {
      setLive(false);
    };
    es.addEventListener("update", () => {
      scheduleSync();
    });

    const onFocus = () => {
      scheduleSync();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        scheduleSync();
      }
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      if (timer) clearTimeout(timer);
      es.close();
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled, repoId]);

  return { live: enabled && live };
}
