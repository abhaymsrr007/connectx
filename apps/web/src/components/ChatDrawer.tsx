"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { CallHistoryItem, ChatMessage } from "@/lib/api";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

function resolveRecordingUrl(recordingUrl?: string | null): string | null {
  if (!recordingUrl) return null;
  if (recordingUrl.startsWith("http://") || recordingUrl.startsWith("https://")) {
    return recordingUrl;
  }
  return `${API_BASE_URL}${recordingUrl}`;
}

type TimelineItem =
  | { kind: "message"; id: string; timestamp: number; data: ChatMessage }
  | { kind: "call"; id: string; timestamp: number; data: CallHistoryItem };

interface ChatDrawerProps {
  peer: { id: string; full_name: string; username: string; avatar_url?: string | null };
  currentUserId: string;
  isOnline: boolean;
  messages: ChatMessage[];
  calls: CallHistoryItem[];
  loading: boolean;
  loadingOlder: boolean;
  hasMore: boolean;
  isPeerTyping: boolean;
  onLoadOlder: () => void;
  onSend: (text: string) => void;
  onTyping: (isTyping: boolean) => void;
  onStartCall: (peer: { id: string; full_name: string }, callType: "audio" | "video") => void;
  onClose: () => void;
}

function formatMsgTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(seconds?: number | null): string {
  if (!seconds || seconds <= 0) return "";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export function ChatDrawer({
  peer,
  currentUserId,
  isOnline,
  messages,
  calls,
  loading,
  loadingOlder,
  hasMore,
  isPeerTyping,
  onLoadOlder,
  onSend,
  onTyping,
  onStartCall,
  onClose,
}: ChatDrawerProps) {
  const [text, setText] = useState("");
  const [expanded, setExpanded] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevHeightRef = useRef(0);
  const isLoadingOlderRef = useRef(false);

  // Merge messages + peer calls sorted chronologically (WhatsApp-style timeline)
  const timeline = useMemo<TimelineItem[]>(() => {
    const msgItems: TimelineItem[] = messages.map((m) => ({
      kind: "message",
      id: `msg-${m.id}`,
      timestamp: new Date(m.created_at).getTime(),
      data: m,
    }));

    const callItems: TimelineItem[] = calls.map((c) => ({
      kind: "call",
      id: `call-${c.id}`,
      timestamp: new Date(c.created_at).getTime(),
      data: c,
    }));

    return [...msgItems, ...callItems].sort((a, b) => a.timestamp - b.timestamp);
  }, [messages, calls]);

  // Scroll to bottom only for new items (not when prepending older history)
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    if (isLoadingOlderRef.current) {
      const diff = el.scrollHeight - prevHeightRef.current;
      el.scrollTop = diff;
      isLoadingOlderRef.current = false;
      return;
    }

    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [timeline.length, expanded]);

  function handleScroll() {
    const el = scrollContainerRef.current;
    if (!el || !hasMore || loadingOlder) return;
    if (el.scrollTop <= 40) {
      prevHeightRef.current = el.scrollHeight;
      isLoadingOlderRef.current = true;
      onLoadOlder();
    }
  }

  function handleChange(value: string) {
    setText(value);
    onTyping(Boolean(value.trim()));
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => onTyping(false), 1500);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setText("");
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
  }

  return (
    <div
      className={`fixed z-40 bg-[#111827] border border-[#1F2937] shadow-2xl flex flex-col overflow-hidden transition-all duration-200 ${
        expanded
          ? "inset-3 sm:inset-0 rounded-xl"
          : "bottom-0 right-4 w-[340px] sm:w-[380px] h-[480px] rounded-t-xl border-b-0"
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3 bg-[#161E2E] border-b border-[#1F2937] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative w-8 h-8 rounded-full bg-[#4F46E5]/20 flex items-center justify-center text-xs font-semibold text-[#8083FF] shrink-0">
            {peer.full_name.slice(0, 2).toUpperCase()}
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-[#161E2E] ${
                isOnline ? "bg-[#10B981]" : "bg-[#6B7280]"
              }`}
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#F9FAFB] truncate">
              {peer.full_name}
            </p>
            <p className="text-[11px] text-[#9CA3AF]">
              {isOnline ? "Online" : "Offline"}
            </p>
          </div>
        </div>

        {/* Call, Expand & Close Controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onStartCall(peer, "audio")}
            aria-label={`Audio call ${peer.full_name}`}
            title="Audio call"
            className="w-8 h-8 rounded-lg hover:bg-[#1F2937] text-[#9CA3AF] hover:text-[#F9FAFB] flex items-center justify-center transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">call</span>
          </button>
          <button
            type="button"
            onClick={() => onStartCall(peer, "video")}
            aria-label={`Video call ${peer.full_name}`}
            title="Video call"
            className="w-8 h-8 rounded-lg hover:bg-[#1F2937] text-[#9CA3AF] hover:text-[#F9FAFB] flex items-center justify-center transition-colors"
          >
            <span className="material-symbols-outlined text-[19px]">
              videocam
            </span>
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? "Shrink chat" : "Expand chat"}
            title={expanded ? "Minimize" : "Expand"}
            className="w-8 h-8 rounded-lg hover:bg-[#1F2937] text-[#9CA3AF] hover:text-[#F9FAFB] flex items-center justify-center transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">
              {expanded ? "close_fullscreen" : "open_in_full"}
            </span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            title="Close"
            className="w-8 h-8 rounded-lg hover:bg-[#1F2937] text-[#9CA3AF] hover:text-[#F9FAFB] flex items-center justify-center transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
      </div>

      {/* Messages + Call History Timeline */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-3 sm:p-4 flex flex-col gap-2.5 bg-[#0B0F19]"
      >
        {loadingOlder && (
          <p className="text-[11px] text-[#9CA3AF] text-center py-1">
            Loading older messages...
          </p>
        )}

        {loading ? (
          <p className="text-xs text-[#9CA3AF] text-center my-auto">
            Loading chat...
          </p>
        ) : timeline.length === 0 ? (
          <p className="text-xs text-[#9CA3AF] text-center my-auto">
            No messages or calls yet. Say hi!
          </p>
        ) : (
          timeline.map((item) => {
            if (item.kind === "call") {
              const c = item.data;
              const isOutgoing = c.direction === "outgoing";
              const isMissedOrDeclined =
                c.status === "missed" || c.status === "declined";
              const isVideo = c.call_type === "video";
              const durationText = formatDuration(c.duration_seconds);
              const recordingSrc = resolveRecordingUrl(c.recording_url);

              const label = isMissedOrDeclined
                ? c.status === "missed"
                  ? isOutgoing
                    ? `No answer · ${isVideo ? "Video" : "Voice"} call`
                    : `Missed ${isVideo ? "video" : "voice"} call`
                  : `Declined ${isVideo ? "video" : "voice"} call`
                : c.status === "ringing"
                ? `Ringing ${isVideo ? "video" : "voice"} call...`
                : `${isOutgoing ? "Outgoing" : "Incoming"} ${
                    isVideo ? "video" : "voice"
                  } call${durationText ? ` · ${durationText}` : ""}`;

              return (
                <div
                  key={item.id}
                  className={`self-center my-1 px-3.5 py-2 rounded-xl border text-left flex flex-col gap-2 max-w-[85%] ${
                    isMissedOrDeclined
                      ? "bg-[#7F1D1D]/20 border-[#EF4444]/30"
                      : "bg-[#161E2E] border-[#1F2937]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onStartCall(peer, isVideo ? "video" : "audio")}
                    className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-90"
                  >
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        isMissedOrDeclined
                          ? "bg-[#EF4444]/20 text-[#F87171]"
                          : "bg-[#10B981]/20 text-[#6FFBBE]"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {isMissedOrDeclined
                          ? isVideo
                            ? "missed_video_call"
                            : "call_missed"
                          : isVideo
                          ? "videocam"
                          : "call"}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-medium truncate ${
                          isMissedOrDeclined ? "text-[#FCA5A5]" : "text-[#F9FAFB]"
                        }`}
                      >
                        {label}
                      </p>
                      <p className="text-[10px] text-[#9CA3AF]">
                        {formatMsgTime(c.created_at)} · Tap to call back
                      </p>
                    </div>
                  </button>

                  {recordingSrc && (
                    <div className="pt-2 border-t border-[#1F2937]/80">
                      <p className="mb-1 text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                        Call Recording
                      </p>
                      <audio
                        controls
                        preload="none"
                        src={recordingSrc}
                        className="h-8 w-full min-w-[210px]"
                      />
                    </div>
                  )}
                </div>
              );
            }

            const m = item.data;
            const mine = m.sender_id === currentUserId;
            return (
              <div
                key={item.id}
                className={`flex flex-col max-w-[75%] ${
                  mine ? "self-end items-end" : "self-start items-start"
                }`}
              >
                <div
                  className={`px-3 py-2 rounded-2xl text-sm break-words ${
                    mine
                      ? "bg-[#4F46E5] text-white rounded-br-sm"
                      : "bg-[#1F2937] text-[#F9FAFB] rounded-bl-sm"
                  }`}
                >
                  {m.body}
                </div>
                <span className="text-[10px] text-[#6B7280] mt-0.5 px-1 inline-flex items-center gap-1">
                  {formatMsgTime(m.created_at)}
                  {mine && (
                    <span
                      className={`font-semibold ${
                        m.is_read ? "text-[#60A5FA]" : "text-[#6B7280]"
                      }`}
                    >
                      {m.is_read ? "✓✓" : "✓"}
                    </span>
                  )}
                </span>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Typing Indicator inside Typing Bar area */}
      {isPeerTyping && (
        <div className="px-3 py-1 bg-[#111827] border-t border-[#1F2937]/60 text-[11px] text-[#6FFBBE] flex items-center gap-1.5 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-[#6FFBBE] animate-pulse" />
          <span>{peer.full_name.split(" ")[0]} is typing...</span>
        </div>
      )}

      {/* Input / Typing Bar */}
      <form
        onSubmit={handleSubmit}
        className="p-2.5 bg-[#111827] border-t border-[#1F2937] flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={text}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 px-3 py-2 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-sm text-[#F9FAFB] placeholder-[#9CA3AF] focus:border-[#6366F1] focus:outline-none"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className="w-9 h-9 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-40 text-white flex items-center justify-center transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">send</span>
        </button>
      </form>
    </div>
  );
}