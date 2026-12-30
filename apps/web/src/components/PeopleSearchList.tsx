"use client";

import { User } from "@/lib/api";

interface PeopleSearchListProps {
  query: string;
  results: User[];
  searching: boolean;
  onlineUsers: Set<string>;
  unreadCounts: Record<string, number>;
  onStartCall: (user: User, callType: "audio" | "video") => void;
  onOpenChat: (user: User) => void;
}

export function PeopleSearchList({
  query,
  results,
  searching,
  onlineUsers,
  unreadCounts,
  onStartCall,
  onOpenChat,
}: PeopleSearchListProps) {
  const trimmed = query.trim();

  return (
    <section id="people-directory" className="xl:col-span-2 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-[#F9FAFB]">
          {trimmed ? "Search Results" : "People"}
        </h2>
        {searching && <span className="text-xs text-[#9CA3AF]">Searching...</span>}
      </div>

      {!trimmed ? (
        <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-8 text-center flex flex-col items-center gap-2">
          <span className="material-symbols-outlined text-[28px] text-[#6366F1]">
            person_search
          </span>
          <p className="text-sm font-medium text-[#F9FAFB]">
            Find someone to connect with
          </p>
          <p className="text-xs text-[#9CA3AF]">
            Search by @username or email to see live status, chat, or start a call.
          </p>
        </div>
      ) : results.length === 0 && !searching ? (
        <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-8 text-center text-sm text-[#9CA3AF]">
          No users found matching &quot;{query}&quot;.
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {results.map((person) => {
            const isOnline = onlineUsers.has(person.id);
            const unread = unreadCounts[person.id] ?? 0;

            return (
              <article
                key={person.id}
                className="rounded-xl bg-[#111827] border border-[#1F2937] hover:border-[#374151] p-4 flex items-center justify-between gap-4 transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="relative shrink-0">
                    <div className="w-10 h-10 rounded-full overflow-hidden border border-[#1F2937] bg-[#4F46E5]/20 flex items-center justify-center text-xs font-semibold text-[#8083FF]">
                      {person.avatar_url ? (
                        <img
                          src={person.avatar_url}
                          alt={person.full_name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        person.full_name.slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ring-2 ring-[#111827] ${
                        isOnline ? "bg-[#10B981]" : "bg-[#6B7280]"
                      }`}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#F9FAFB] truncate">
                        {person.full_name}
                      </h3>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full border border-[#1F2937] bg-[#161E2E] ${
                          isOnline ? "text-[#6FFBBE]" : "text-[#9CA3AF]"
                        }`}
                      >
                        {isOnline ? "Online" : "Offline"}
                      </span>
                    </div>
                    <p className="text-xs text-[#9CA3AF] truncate">
                      <span className="font-mono">@{person.username}</span> ·{" "}
                      {person.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenChat(person)}
                    aria-label={`Chat with ${person.full_name}`}
                    className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#161E2E] hover:bg-[#1B2436] border border-[#1F2937] text-[#F9FAFB] transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      chat
                    </span>
                    {unread > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#EF4444] text-[10px] font-semibold text-white flex items-center justify-center">
                        {unread}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onStartCall(person, "audio")}
                    aria-label={`Audio call ${person.full_name}`}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#161E2E] hover:bg-[#1B2436] border border-[#1F2937] text-[#F9FAFB] transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      call
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onStartCall(person, "video")}
                    aria-label={`Video call ${person.full_name}`}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      videocam
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}