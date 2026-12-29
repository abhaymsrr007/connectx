"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { User, userApi } from "@/lib/api";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    userApi
      .me()
      .then((me) => setUser(me))
      .catch(() => router.replace("/login"))
      .finally(() => setLoading(false));
  }, [router]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const results = await userApi.search(q);
        setSearchResults(results);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  if (loading || !user) {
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
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search users by username or email..."
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-[#F9FAFB] placeholder-[#9CA3AF] text-sm focus:border-[#6366F1] focus:ring-1 focus:ring-[#6366F1] focus:outline-none"
          />
        </div>
      }
    >
      <div className="flex flex-col gap-8">
        {/* Welcome Header */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight text-[#F9FAFB]">
              Welcome back, {user.full_name.split(" ")[0]}
            </h1>
            <p className="text-sm text-[#9CA3AF]">
              Search for people by username or email to start a call.
            </p>
          </div>
          <button
            type="button"
            disabled
            title="WebRTC video calling arrives in Phase 4"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#4F46E5] opacity-70 cursor-not-allowed text-white text-sm font-medium shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">
              videocam
            </span>
            <span>Start Video Call</span>
          </button>
        </section>

        {/* People & Recent Activity Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          {/* People / Search Results */}
          <section id="people-directory" className="xl:col-span-2 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#F9FAFB]">
                {searchQuery.trim() ? "Search Results" : "People"}
              </h2>
              {searching && (
                <span className="text-xs text-[#9CA3AF]">Searching...</span>
              )}
            </div>

            {!searchQuery.trim() ? (
              <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-8 text-center flex flex-col items-center gap-2">
                <span className="material-symbols-outlined text-[28px] text-[#6366F1]">
                  person_search
                </span>
                <p className="text-sm font-medium text-[#F9FAFB]">
                  Find someone to connect with
                </p>
                <p className="text-xs text-[#9CA3AF]">
                  Use the search bar above to look up users by @username or email.
                </p>
              </div>
            ) : searchResults.length === 0 && !searching ? (
              <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-8 text-center text-sm text-[#9CA3AF]">
                No users found matching &quot;{searchQuery}&quot;.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {searchResults.map((person) => (
                  <article
                    key={person.id}
                    className="rounded-xl bg-[#111827] border border-[#1F2937] hover:border-[#374151] p-4 flex items-center justify-between gap-4 transition-colors"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-10 h-10 rounded-full overflow-hidden border border-[#1F2937] bg-[#4F46E5]/20 flex items-center justify-center text-xs font-semibold text-[#8083FF] shrink-0">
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
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#F9FAFB] truncate">
                          {person.full_name}
                        </h3>
                        <p className="text-xs text-[#9CA3AF] truncate">
                          <span className="font-mono">@{person.username}</span>{" "}
                          · {person.email}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled
                        title="Audio calling arrives in Phase 4"
                        aria-label={`Audio call ${person.full_name}`}
                        className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#161E2E] border border-[#1F2937] text-[#9CA3AF] opacity-60 cursor-not-allowed"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          call
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled
                        title="Video calling arrives in Phase 4"
                        aria-label={`Video call ${person.full_name}`}
                        className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#4F46E5] text-white opacity-60 cursor-not-allowed"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          videocam
                        </span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Recent Activity Panel */}
          <section className="flex flex-col gap-4">
            <h2 className="text-base font-semibold text-[#F9FAFB]">
              Recent Activity
            </h2>
            <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-6 text-center flex flex-col items-center gap-2">
              <span className="material-symbols-outlined text-[24px] text-[#9CA3AF]">
                history
              </span>
              <p className="text-sm font-medium text-[#F9FAFB]">No calls yet</p>
              <p className="text-xs text-[#9CA3AF]">
                Your recent audio and video calls will appear here once calling
                is enabled in Phase 4.
              </p>
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}