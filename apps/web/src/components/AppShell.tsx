"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useActionState, useState } from "react";
import { authApi, User } from "@/lib/api";

interface AppShellProps {
  user: User;
  children: ReactNode;
  topBarContent?: ReactNode;
}

export function AppShell({ user, children, topBarContent }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  async function logoutHandler(): Promise<null> {
    try {
      await authApi.logout();
    } finally {
      router.push("/login");
    }
    return null;
  }

  const [, logoutAction, isLoggingOut] = useActionState<null, FormData>(
    logoutHandler,
    null
  );

  const navItems = [
    { href: "/dashboard", label: "Home / Calls", icon: "home" },
    { href: "/dashboard#people-directory", label: "Contacts", icon: "group" },
    { href: "/settings", label: "Profile Settings", icon: "settings" },
  ];

  const initials = user.full_name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#0B0F19] text-[#F9FAFB]">
      {/* Left Sidebar */}
      <aside className="w-full lg:w-[260px] lg:min-h-screen shrink-0 bg-[#111827] border-b lg:border-b-0 lg:border-r border-[#1F2937] flex flex-col justify-between">
        <div>
          <div className="h-16 px-6 flex items-center justify-between border-b border-[#1F2937]">
            <Link href="/dashboard" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#4F46E5] flex items-center justify-center text-white shrink-0">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M4 7.5C4 5.567 5.567 4 7.5 4H13.5C15.433 4 17 5.567 17 7.5V16.5C17 18.433 15.433 20 13.5 20H7.5C5.567 20 4 18.433 4 16.5V7.5Z"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <path
                    d="M17 9.5L21 7V17L17 14.5V9.5Z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <span className="text-base font-semibold tracking-tight text-[#F9FAFB]">
                ConnectX
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Toggle navigation"
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#9CA3AF] hover:bg-[#161E2E]"
            >
              <span className="material-symbols-outlined text-[20px]">menu</span>
            </button>
          </div>

          <nav
            aria-label="Primary"
            className={`${mobileNavOpen ? "flex" : "hidden"} lg:flex flex-col gap-1 p-4`}
          >
            {navItems.map((item) => {
              const isActive =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : item.href === "/settings"
                    ? pathname === "/settings"
                    : false;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-[#1B2436] text-[#F9FAFB] border border-[#374151]"
                      : "text-[#9CA3AF] hover:text-[#F9FAFB] hover:bg-[#161E2E]"
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[18px] ${
                      isActive ? "text-[#6366F1]" : ""
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Logged-in User Card */}
        <div className="hidden lg:flex flex-col gap-2 p-4 border-t border-[#1F2937]">
          <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#161E2E] border border-[#1F2937]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative shrink-0">
                <div className="w-10 h-10 rounded-full overflow-hidden border border-[#1F2937] bg-[#4F46E5]/20 flex items-center justify-center text-xs font-semibold text-[#8083FF]">
                  {user.avatar_url ? (
                    <img
                      src={user.avatar_url}
                      alt={user.full_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </div>
                <span
                  role="status"
                  aria-label="Online"
                  className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#10B981] ring-2 ring-[#111827]"
                />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#F9FAFB] truncate">
                  {user.full_name}
                </p>
                <p className="font-mono text-xs text-[#9CA3AF] truncate">
                  @{user.username}
                </p>
              </div>
            </div>

            <form action={logoutAction}>
              <button
                type="submit"
                disabled={isLoggingOut}
                aria-label="Logout"
                title="Logout"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#1B2436] disabled:opacity-50 transition-colors shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]">
                  logout
                </span>
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-6 lg:px-8 border-b border-[#1F2937] bg-[#111827] flex items-center justify-between gap-4">
          <div className="flex-1 max-w-xl">{topBarContent}</div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#161E2E] border border-[#1F2937] text-[#6FFBBE] text-xs font-medium shrink-0">
            <span className="w-2 h-2 rounded-full bg-[#10B981]" />
            Online
          </span>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-5xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}