"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CallHistoryItem, getCallHistory } from "@/lib/api";

export type CallFilter = "all" | "missed" | "incoming" | "outgoing";

interface UseCallHistoryOptions {
  filter?: CallFilter;
  pageSize?: number;
  autoLoad?: boolean;
}

function dedupeCalls(items: CallHistoryItem[]): CallHistoryItem[] {
  const map = new Map<string, CallHistoryItem>();
  for (const item of items) {
    // Latest entry with the same id wins (keeps updated status, duration, recording_url)
    map.set(item.id, item);
  }
  return Array.from(map.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export function useCallHistory({
  filter = "all",
  pageSize = 20,
  autoLoad = true,
}: UseCallHistoryOptions = {}) {
  const [items, setItems] = useState<CallHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const offsetRef = useRef(0);
  const inFlightRef = useRef(false);

  const loadInitial = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setLoading(true);
    setError(null);
    offsetRef.current = 0;

    try {
      const data = await getCallHistory({ filter, limit: pageSize, offset: 0 });
      const unique = dedupeCalls(data);
      setItems(unique);
      setHasMore(data.length === pageSize);
      offsetRef.current = data.length;
    } catch (err: any) {
      setError(err?.message || "Failed to load call history");
    } finally {
      setLoading(false);
      inFlightRef.current = false;
    }
  }, [filter, pageSize]);

  const loadMore = useCallback(async () => {
    if (inFlightRef.current || !hasMore || loading) return;
    inFlightRef.current = true;
    setLoadingMore(true);
    setError(null);

    try {
      const data = await getCallHistory({
        filter,
        limit: pageSize,
        offset: offsetRef.current,
      });
      setItems((prev) => dedupeCalls([...prev, ...data]));
      setHasMore(data.length === pageSize);
      offsetRef.current += data.length;
    } catch (err: any) {
      setError(err?.message || "Failed to load more calls");
    } finally {
      setLoadingMore(false);
      inFlightRef.current = false;
    }
  }, [filter, pageSize, hasMore, loading]);

  // Real-time WebSocket insert/update (new call, missed call, or CDR recording ready)
  const upsertCall = useCallback((call: CallHistoryItem) => {
    setItems((prev) => dedupeCalls([call, ...prev]));
  }, []);

  useEffect(() => {
    if (autoLoad) {
      loadInitial();
    }
  }, [autoLoad, loadInitial]);

  return {
    items,
    loading,
    loadingMore,
    hasMore,
    error,
    refresh: loadInitial,
    loadMore,
    upsertCall,
  };
}