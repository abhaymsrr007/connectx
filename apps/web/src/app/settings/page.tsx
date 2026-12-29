"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { User, userApi } from "@/lib/api";

interface SettingsState {
  error: string | null;
  saved: boolean;
}

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [avatarPreview, setAvatarPreview] = useState("");

  useEffect(() => {
    userApi
      .me()
      .then((me) => {
        setUser(me);
        setAvatarPreview(me.avatar_url ?? "");
      })
      .catch(() => router.replace("/login"))
      .finally(() => setLoading(false));
  }, [router]);

  async function saveProfileAction(
    _prevState: SettingsState,
    formData: FormData
  ): Promise<SettingsState> {
    const full_name = String(formData.get("full_name") ?? "").trim();
    const avatar_url = String(formData.get("avatar_url") ?? "").trim() || null;

    try {
      const updated = await userApi.updateMe({ full_name, avatar_url });
      setUser(updated);
      setAvatarPreview(updated.avatar_url ?? "");
      return { error: null, saved: true };
    } catch (err) {
      return {
        error: err instanceof Error ? err.message : "Failed to update profile",
        saved: false,
      };
    }
  }

  const [state, formAction, isPending] = useActionState<
    SettingsState,
    FormData
  >(saveProfileAction, { error: null, saved: false });

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-[#0B0F19] flex items-center justify-center text-sm text-[#9CA3AF]">
        Loading settings...
      </div>
    );
  }

  return (
    <AppShell user={user}>
      <div className="max-w-3xl flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[#F9FAFB]">
            Profile Settings
          </h1>
          <p className="text-sm text-[#9CA3AF]">
            Manage your ConnectX display identity, avatar, and account details.
          </p>
        </div>

        <section className="rounded-xl bg-[#111827] border border-[#1F2937] p-8 flex flex-col gap-6">
          {/* Identity Preview Header */}
          <div className="flex items-center gap-4 pb-6 border-b border-[#1F2937]">
            <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-[#1F2937] bg-[#161E2E] flex items-center justify-center text-lg font-semibold text-[#8083FF] shrink-0">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt={user.full_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                user.full_name.slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-semibold text-[#F9FAFB]">
                  {user.full_name}
                </h2>
                {user.is_verified && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#161E2E] border border-[#1F2937] text-[#6FFBBE] text-xs font-medium">
                    <span className="material-symbols-outlined text-[14px] text-[#10B981]">
                      verified
                    </span>
                    Verified
                  </span>
                )}
              </div>
              <p className="font-mono text-xs text-[#9CA3AF]">
                @{user.username} · {user.email}
              </p>
            </div>
          </div>

          {state.error && (
            <div className="rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30 px-3 py-2 text-sm text-[#FFB3AD]">
              {state.error}
            </div>
          )}

          <form action={formAction} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-[#F9FAFB]">
                Full Name
              </span>
              <input
                type="text"
                name="full_name"
                defaultValue={user.full_name}
                required
                minLength={2}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-[#F9FAFB] text-sm focus:border-[#6366F1] focus:ring-1 focus:ring-[#6366F1] focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-[#F9FAFB]">
                Avatar URL
              </span>
              <input
                type="url"
                name="avatar_url"
                defaultValue={user.avatar_url ?? ""}
                onChange={(e) => setAvatarPreview(e.target.value.trim())}
                placeholder="https://example.com/avatar.jpg"
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-[#F9FAFB] font-mono text-xs focus:border-[#6366F1] focus:ring-1 focus:ring-[#6366F1] focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#9CA3AF]">
                  Email Address (read-only)
                </span>
                <input
                  type="email"
                  value={user.email}
                  readOnly
                  className="w-full px-3 py-2.5 rounded-lg bg-[#161E2E] border border-[#1F2937] text-[#9CA3AF] text-sm cursor-not-allowed"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#9CA3AF]">
                  Username (read-only)
                </span>
                <input
                  type="text"
                  value={`@${user.username}`}
                  readOnly
                  className="w-full px-3 py-2.5 rounded-lg bg-[#161E2E] border border-[#1F2937] text-[#9CA3AF] font-mono text-xs cursor-not-allowed"
                />
              </label>
            </div>

            <div className="pt-4 border-t border-[#1F2937] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              {state.saved ? (
                <span className="text-sm text-[#6FFBBE] flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px]">
                    check_circle
                  </span>
                  Changes saved
                </span>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2 sm:ml-auto">
                <Link
                  href="/dashboard"
                  className="px-4 py-2.5 rounded-lg bg-[#161E2E] hover:bg-[#1B2436] border border-[#1F2937] text-[#F9FAFB] text-sm font-medium transition-colors"
                >
                  Back to Dashboard
                </Link>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 text-white text-sm font-medium transition-colors"
                >
                  {isPending ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          </form>
        </section>
      </div>
    </AppShell>
  );
}