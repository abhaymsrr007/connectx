"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { callApi, CallHistoryItem } from "@/lib/api";

const PAGE_SIZE = 10;

export function useCallHistory() {
    const [items, setItems] = useState<CallHistoryItem[]>([]);
    const [hasMore, setHasMore] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);

    const scrollRef = useRef<HTMLDivElement | null>(null);
    const sentinelRef = useRef<HTMLDivElement | null>(null);
    const offsetRef = useRef(0);
    const loadingRef = useRef(false);

    const load = useCallback(async (append = false) => {
        if (loadingRef.current) return;
        loadingRef.current = true;
        if (append) setLoadingMore(true);

        const offset = append ? offsetRef.current : 0;

        try {
            const data = await callApi.history({ limit: PAGE_SIZE, offset });
            setItems((prev) => {
                const merged = append ? [...prev, ...data] : data;
                return Array.from(new Map(merged.map((item) => [item.id, item])).values());
            });
            offsetRef.current = offset + data.length;
            setHasMore(data.length === PAGE_SIZE);
        } catch {
            if (!append) setItems([]);
            setHasMore(false);
        } finally {
            loadingRef.current = false;
            setLoadingMore(false);
        }
    }, []);

    useEffect(() => {
        const root = scrollRef.current;
        const target = sentinelRef.current;
        if (!root || !target || !hasMore) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && hasMore && !loadingRef.current) {
                    load(true);
                }
            },
            { root, rootMargin: "80px" }
        );

        observer.observe(target);
        return () => observer.disconnect();
    }, [hasMore, items.length, load]);

    return { items, hasMore, loadingMore, scrollRef, sentinelRef, load };
}