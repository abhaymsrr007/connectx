"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { ChatMessage } from "@/lib/api";

interface ChatDrawerProps {
  peer: { id: string; full_name: string; username: string; avatar_url?: string | null };
  currentUserId: string;
  isOnline: boolean;
  messages: ChatMessage[];
  loading: boolean;
  loadingOlder: boolean;
  hasMore: boolean;
  isPeerTyping: boolean;
  onLoadOlder: () => void;
  onSend: (text: string) => void;
  onTyping: (isTyping: boolean) => void;
  onClose: () => void;
}

function formatMsgTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ChatDrawer({
  peer,
  currentUserId,
  isOnline,
  messages,
  loading,
  loadingOlder,
  hasMore,
  isPeerTyping,
  onLoadOlder,
  onSend,
  onTyping,
  onClose,
}: ChatDrawerProps) {
  const [text, setText] = useState("");
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevHeightRef = useRef(0);
  const isLoadingOlderRef = useRef(false);

  // Scroll to bottom only for new messages (not when prepending older history)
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
  }, [messages.length, isPeerTyping]);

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
    <div className="fixed bottom-0 right-4 z-40 w-[340px] sm:w-[380px] h-[460px] rounded-t-xl bg-[#111827] border border-b-0 border-[#1F2937] shadow-2xl flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 bg-[#161E2E] border-b border-[#1F2937] flex items-center justify-between">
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
              {isPeerTyping ? (
                <span className="text-[#6FFBBE]">typing...</span>
              ) : isOnline ? (
                "Online"
              ) : (
                "Offline"
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close chat"
          className="text-[#9CA3AF] hover:text-[#F9FAFB] transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>

      {/* Messages */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-3 flex flex-col gap-2 bg-[#0B0F19]"
      >
        {loadingOlder && (
          <p className="text-[11px] text-[#9CA3AF] text-center py-1">
            Loading older messages...
          </p>
        )}

        {loading ? (
          <p className="text-xs text-[#9CA3AF] text-center my-auto">
            Loading messages...
          </p>
        ) : messages.length === 0 ? (
          <p className="text-xs text-[#9CA3AF] text-center my-auto">
            No messages yet. Say hi!
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.sender_id === currentUserId;
            return (
              <div
                key={m.id}
                className={`flex flex-col max-w-[80%] ${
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

        {isPeerTyping && (
          <div className="self-start px-3 py-1.5 rounded-2xl rounded-bl-sm bg-[#1F2937] text-xs text-[#9CA3AF] italic">
            typing...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="p-2.5 bg-[#111827] border-t border-[#1F2937] flex items-center gap-2"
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