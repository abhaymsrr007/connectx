"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CallFilter, CallHistoryItem, getCallHistory } from "@/lib/api";

interface UseCallHistoryOptions {
  filter?: CallFilter;
  pageSize?: number;
  autoLoad?: boolean;
}

function dedupeCalls(items: CallHistoryItem[]): CallHistoryItem[] {
  const map = new Map<string, CallHistoryItem>();
  for (const item of items) {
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
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(
    async (append = false) => {
      if (inFlightRef.current) return;
      if (append && (!hasMore || loading)) return;

      inFlightRef.current = true;
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        offsetRef.current = 0;
      }
      setError(null);

      try {
        const data = await getCallHistory({
          filter,
          limit: pageSize,
          offset: append ? offsetRef.current : 0,
        });

        setItems((prev) => (append ? dedupeCalls([...prev, ...data]) : dedupeCalls(data)));
        setHasMore(data.length === pageSize);
        offsetRef.current = (append ? offsetRef.current : 0) + data.length;
      } catch (err: any) {
        setError(err?.message || "Failed to load call history");
      } finally {
        setLoading(false);
        setLoadingMore(false);
        inFlightRef.current = false;
      }
    },
    [filter, pageSize, hasMore, loading]
  );

  const refresh = useCallback(() => load(false), [load]);
  const loadMore = useCallback(() => load(true), [load]);

  const upsertCall = useCallback((call: CallHistoryItem) => {
    setItems((prev) => dedupeCalls([call, ...prev]));
  }, []);

  // Auto-load on mount / filter change
  useEffect(() => {
    if (autoLoad) {
      load(false);
    }
  }, [autoLoad, filter, pageSize]); // eslint-disable-line react-hooks/exhaustive-deps

  // Infinite scroll observer for RecentActivityCard
  useEffect(() => {
    const sentinel = sentinelRef.current;
    const root = scrollRef.current;
    if (!sentinel || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !inFlightRef.current && hasMore) {
          load(true);
        }
      },
      { root, threshold: 0.1 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, load]);

  return {
    items,
    loading,
    loadingMore,
    hasMore,
    error,
    scrollRef,
    sentinelRef,
    load,
    refresh,
    loadMore,
    upsertCall,
  };
}