"use client";

import Link from "next/link";
import { RefObject } from "react";
import { CallHistoryItem } from "@/lib/api";

const API_BASE_URL =  "http://127.0.0.1:8000";

function resolveRecordingUrl(recordingUrl?: string | null): string | null {
  if (!recordingUrl) return null;
  if (recordingUrl.startsWith("http://") || recordingUrl.startsWith("https://")) {
    return recordingUrl;
  }
  return `${API_BASE_URL}${recordingUrl}`;
}

export interface PeerInfo {
  id: string;
  full_name: string;
  username: string;
  avatar_url?: string | null;
}

interface RecentActivityCardProps {
  items: CallHistoryItem[];
  loadingMore: boolean;
  scrollRef: RefObject<HTMLDivElement | null>;
  sentinelRef: RefObject<HTMLDivElement | null>;
  unreadCounts: Record<string, number>;
  onCallBack: (peer: PeerInfo, callType: "audio" | "video") => void;
  onOpenChat: (peer: PeerInfo) => void;
}

function formatDuration(seconds: number | null): string {
  if (!seconds || seconds <= 0) return "0s";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

function formatCallTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function RecentActivityCard({
  items,
  loadingMore,
  scrollRef,
  sentinelRef,
  unreadCounts,
  onCallBack,
  onOpenChat,
}: RecentActivityCardProps) {
  return (
    <section className="flex flex-col gap-4 min-w-0">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-[#F9FAFB]">Recent Activity</h2>
        <Link
          href="/calls"
          className="text-xs text-[#8083FF] hover:text-[#A5B4FC] transition-colors"
        >
          View all →
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-6 text-center flex flex-col items-center gap-2">
          <span className="material-symbols-outlined text-[24px] text-[#9CA3AF]">
            history
          </span>
          <p className="text-sm font-medium text-[#F9FAFB]">No calls yet</p>
          <p className="text-xs text-[#9CA3AF]">
            Your recent audio and video calls will appear here.
          </p>
        </div>
      ) : (
        <div
          ref={scrollRef}
          className="rounded-xl bg-[#111827] border border-[#1F2937] divide-y divide-[#1F2937] overflow-y-auto max-h-[420px]"
        >
          {items.map((item, index) => {
            const isMissed =
              item.status === "missed" || item.status === "declined";
            const icon = isMissed
              ? "call_missed"
              : item.direction === "outgoing"
                ? "call_made"
                : "call_received";
            const unread = unreadCounts[item.peer.id] ?? 0;
            const recordingSrc = resolveRecordingUrl(item.recording_url);

            return (
              <div
                key={`${item.id}-${index}`}
                className="p-4 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full overflow-hidden border border-[#1F2937] bg-[#4F46E5]/20 flex items-center justify-center text-xs font-semibold text-[#8083FF] shrink-0">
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
                        {item.peer.full_name}
                      </p>
                      <p
                        className={`text-xs flex items-center gap-1 ${isMissed ? "text-[#FFB3AD]" : "text-[#9CA3AF]"
                          }`}
                      >
                        <span
                          className={`material-symbols-outlined text-[14px] ${isMissed ? "text-[#EF4444]" : "text-[#10B981]"
                            }`}
                        >
                          {icon}
                        </span>
                        <span className="truncate">
                          {item.status === "completed"
                            ? `${item.call_type} · ${formatDuration(item.duration_seconds)}`
                            : `${item.status} ${item.call_type}`}
                          {" · "}
                          {formatCallTime(item.created_at)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenChat(item.peer)}
                      aria-label={`Chat with ${item.peer.full_name}`}
                      title="Message"
                      className="relative inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#161E2E] hover:bg-[#1B2436] border border-[#1F2937] text-[#9CA3AF] hover:text-[#F9FAFB] transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        chat
                      </span>
                      {unread > 0 && (
                        <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-[#EF4444] text-[9px] font-semibold text-white flex items-center justify-center">
                          {unread}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onCallBack(item.peer, item.call_type)}
                      aria-label={`Call back ${item.peer.full_name}`}
                      title="Call back"
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#161E2E] hover:bg-[#1B2436] border border-[#1F2937] text-[#9CA3AF] hover:text-[#F9FAFB] transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        {item.call_type === "video" ? "videocam" : "call"}
                      </span>
                    </button>
                  </div>
                </div>

                {recordingSrc && (
                  <div className="pl-12">
                    <audio
                      controls
                      preload="none"
                      src={recordingSrc}
                      className="h-8 w-full max-w-xs"
                    />
                  </div>
                )}
                {/* {item.recording_url && (

                  <>
                  <audio
                    controls
                    preload="metadata"
                    src={resolveRecordingUrl(item.recording_url) ?? undefined}
                    className="pl-12"
                    />
                    <div className="">
                      {resolveRecordingUrl(item.recording_url)}
                    </div>
                    </>
                )} */}
              </div>
            );
          })}
          <div
            ref={sentinelRef}
            className="py-2 text-center text-xs text-[#9CA3AF]"
          >
            {loadingMore ? "Loading more..." : null}
          </div>
        </div>
      )}
    </section>
  );
}