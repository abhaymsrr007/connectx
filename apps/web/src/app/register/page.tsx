"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { authApi } from "@/lib/api";

interface FormState {
  error: string | null;
}

export default function RegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);

  async function registerAction(
    _prevState: FormState,
    formData: FormData
  ): Promise<FormState> {
    const full_name = String(formData.get("full_name") ?? "").trim();
    const username = String(formData.get("username") ?? "")
      .trim()
      .replace(/^@/, "");
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    try {
      await authApi.register({ full_name, username, email, password });
      await authApi.login({ email, password });
      router.push("/dashboard");
      return { error: null };
    } catch (err) {
      return {
        error: err instanceof Error ? err.message : "Registration failed",
      };
    }
  }

  const [state, formAction, isPending] = useActionState<FormState, FormData>(
    registerAction,
    { error: null }
  );

  return (
    <main className="relative min-h-screen flex flex-col items-center justify-center px-4 py-12 overflow-hidden bg-[#0B0F19]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-96 opacity-25"
        style={{
          background:
            "radial-gradient(ellipse 60% 50% at 50% 0%, #6366F1 0%, transparent 100%)",
        }}
      />

      <div className="relative z-10 w-full max-w-md">
        <section className="rounded-xl bg-[#111827] border border-[#1F2937] p-8 shadow-2xl flex flex-col gap-6">
          <header className="flex flex-col items-center text-center gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#4F46E5] flex items-center justify-center text-white">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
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
              <span className="text-xl font-semibold tracking-tight text-[#F9FAFB]">
                ConnectX
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-semibold tracking-tight text-[#F9FAFB]">
                Create your account
              </h1>
              <p className="text-sm text-[#9CA3AF]">
                Real-time communication, simplified.
              </p>
            </div>
          </header>

          {state.error && (
            <div className="rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30 px-3 py-2 text-sm text-[#FFB3AD]">
              {state.error}
            </div>
          )}

          <form action={formAction} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-[#F9FAFB]">
                Full name
              </span>
              <input
                type="text"
                name="full_name"
                required
                autoComplete="name"
                placeholder="Abhay Mishra"
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-[#F9FAFB] placeholder-[#9CA3AF] text-sm focus:border-[#6366F1] focus:ring-1 focus:ring-[#6366F1] focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-[#F9FAFB]">
                Username
              </span>
              <div className="relative flex items-center">
                <span className="font-mono text-xs text-[#9CA3AF] absolute left-3">
                  @
                </span>
                <input
                  type="text"
                  name="username"
                  required
                  autoComplete="username"
                  placeholder="abhay"
                  className="w-full pl-8 pr-3 py-2.5 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-[#F9FAFB] placeholder-[#9CA3AF] font-mono text-xs focus:border-[#6366F1] focus:ring-1 focus:ring-[#6366F1] focus:outline-none"
                />
              </div>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-[#F9FAFB]">
                Email address
              </span>
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder="you@connectx.io"
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-[#F9FAFB] placeholder-[#9CA3AF] text-sm focus:border-[#6366F1] focus:ring-1 focus:ring-[#6366F1] focus:outline-none"
              />
            </label>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="register-password"
                className="text-xs font-medium text-[#F9FAFB]"
              >
                Password
              </label>
              <div className="relative flex items-center">
                <input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Create a password"
                  className="w-full pl-3 pr-10 py-2.5 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-[#F9FAFB] placeholder-[#9CA3AF] text-sm focus:border-[#6366F1] focus:ring-1 focus:ring-[#6366F1] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 inline-flex items-center justify-center w-7 h-7 rounded-lg text-[#9CA3AF] hover:text-[#F9FAFB]"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
              <span className="text-xs text-[#9CA3AF]">
                Minimum 8 characters.
              </span>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="mt-1 w-full py-2.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 text-white text-sm font-medium transition-colors"
            >
              {isPending ? "Creating account..." : "Create account"}
            </button>
          </form>

          <footer className="pt-4 border-t border-[#1F2937] text-center">
            <p className="text-sm text-[#9CA3AF]">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-medium text-[#8083FF] hover:underline"
              >
                Sign in
              </Link>
            </p>
          </footer>
        </section>
      </div>
    </main>
  );
}