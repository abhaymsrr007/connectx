"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import {
  callApi,
  CallFilter,
  CallHistoryItem,
  User,
  userApi,
} from "@/lib/api";

const PAGE_SIZE = 20;

const TABS: { key: CallFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "missed", label: "Missed" },
  { key: "incoming", label: "Incoming" },
  { key: "outgoing", label: "Outgoing" },
];

function formatDuration(seconds: number | null): string {
  if (!seconds || seconds <= 0) return "0s";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function CallsPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  const [filter, setFilter] = useState<CallFilter>("all");
  const [search, setSearch] = useState("");
  const [calls, setCalls] = useState<CallHistoryItem[]>([]);
  const [loadingCalls, setLoadingCalls] = useState(false);
  const [hasMore, setHasMore] = useState(false);

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef(0);
  const loadingRef = useRef(false);

  const fetchCalls = useCallback(
    async (activeFilter: CallFilter, offset: number, append: boolean) => {
      if (loadingRef.current) return;
      loadingRef.current = true;
      setLoadingCalls(true);

      try {
        const items = await callApi.history({
          filter: activeFilter,
          limit: PAGE_SIZE,
          offset,
        });
        setCalls((prev) => (append ? [...prev, ...items] : items));
        offsetRef.current = offset + items.length;
        setHasMore(items.length === PAGE_SIZE);
      } catch {
        if (!append) setCalls([]);
        setHasMore(false);
      } finally {
        loadingRef.current = false;
        setLoadingCalls(false);
      }
    },
    []
  );

  useEffect(() => {
    userApi
      .me()
      .then((me) => setUser(me))
      .catch(() => router.replace("/login"))
      .finally(() => setLoadingUser(false));
  }, [router]);

  useEffect(() => {
    if (!user) return;
    offsetRef.current = 0;
    setHasMore(false);
    fetchCalls(filter, 0, false);
  }, [user, filter, fetchCalls]);

  // Infinite scroll observer
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || loadingCalls) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingRef.current) {
          fetchCalls(filter, offsetRef.current, true);
        }
      },
      { rootMargin: "150px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadingCalls, filter, fetchCalls]);

  const filteredCalls = calls.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.peer.full_name.toLowerCase().includes(q) ||
      item.peer.username.toLowerCase().includes(q)
    );
  });

  if (loadingUser || !user) {
    return (
      <div className="min-h-screen bg-[#0B0F19] flex items-center justify-center text-sm text-[#9CA3AF]">
        Loading ConnectX...
      </div>
    );
  }

  return (
    <AppShell
      user={user}
      topBarContent={
        <div className="relative flex items-center">
          <span className="material-symbols-outlined text-[18px] text-[#9CA3AF] absolute left-3 pointer-events-none">
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name or @username..."
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-[#F9FAFB] placeholder-[#9CA3AF] text-sm focus:border-[#6366F1] focus:ring-1 focus:ring-[#6366F1] focus:outline-none"
          />
        </div>
      }
    >
      <div className="flex flex-col gap-6 max-w-4xl">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#F9FAFB]">
              Call History
            </h1>
            <p className="text-sm text-[#9CA3AF]">
              Browse, filter, and review all your audio and video calls.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="px-3.5 py-2 rounded-lg bg-[#161E2E] hover:bg-[#1B2436] border border-[#1F2937] text-xs font-medium text-[#F9FAFB] transition-colors"
          >
            Back to Dashboard
          </Link>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 border-b border-[#1F2937] pb-3 overflow-x-auto">
          {TABS.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#4F46E5] text-white"
                    : "bg-[#111827] text-[#9CA3AF] hover:text-[#F9FAFB] border border-[#1F2937]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Calls List */}
        {loadingCalls && calls.length === 0 ? (
          <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-8 text-center text-sm text-[#9CA3AF]">
            Loading calls...
          </div>
        ) : filteredCalls.length === 0 ? (
          <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-8 text-center flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-[28px] text-[#9CA3AF]">
              history
            </span>
            <p className="text-sm font-medium text-[#F9FAFB]">
              No {filter === "all" ? "" : `${filter} `}calls found
            </p>
          </div>
        ) : (
          <div className="rounded-xl bg-[#111827] border border-[#1F2937] divide-y divide-[#1F2937] overflow-hidden">
            {filteredCalls.map((item) => {
              const isMissedOrDeclined =
                item.status === "missed" || item.status === "declined";
              const icon = isMissedOrDeclined
                ? "call_missed"
                : item.direction === "outgoing"
                  ? "call_made"
                  : "call_received";

              return (
                <div
                  key={item.id}
                  className="p-4 flex items-center justify-between gap-4 hover:bg-[#161E2E]/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full overflow-hidden border border-[#1F2937] bg-[#4F46E5]/20 flex items-center justify-center text-xs font-semibold text-[#8083FF] shrink-0">
                      {item.peer.avatar_url ? (
                        <img
                          src={item.peer.avatar_url}
                          alt={item.peer.full_name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        item.peer.full_name.slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F9FAFB] truncate">
                        {item.peer.full_name}{" "}
                        <span className="font-mono text-xs font-normal text-[#9CA3AF]">
                          @{item.peer.username}
                        </span>
                      </p>
                      <p
                        className={`text-xs flex items-center gap-1 ${
                          isMissedOrDeclined
                            ? "text-[#FFB3AD]"
                            : "text-[#9CA3AF]"
                        }`}
                      >
                        <span
                          className={`material-symbols-outlined text-[14px] ${
                            isMissedOrDeclined
                              ? "text-[#EF4444]"
                              : "text-[#10B981]"
                          }`}
                        >
                          {icon}
                        </span>
                        <span className="capitalize">{item.direction}</span>
                        <span>·</span>
                        <span>
                          {item.status === "completed"
                            ? `${item.call_type} · ${formatDuration(item.duration_seconds)}`
                            : `${item.status} ${item.call_type}`}
                        </span>
                      </p>
                    </div>
                  </div>

                  <span className="text-xs text-[#9CA3AF] shrink-0">
                    {formatDateTime(item.created_at)}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Scroll Sentinel */}
        <div ref={sentinelRef} className="h-4 flex items-center justify-center">
          {loadingCalls && calls.length > 0 && (
            <span className="text-xs text-[#9CA3AF]">Loading more...</span>
          )}
        </div>
      </div>
    </AppShell>
  );
}