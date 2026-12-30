"use client";

import { useState } from "react";
import { useSipPhone } from "@/hooks/useSipPhone";

const PRESETS = {
  "1001": { extension: "1001", password: "connectx1001", target: "1002" },
  "1002": { extension: "1002", password: "connectx1002", target: "1001" },
} as const;

export default function SipTestPage() {
  const [selected, setSelected] = useState<"1001" | "1002">("1001");
  const [targetExt, setTargetExt] = useState("1002");
  const [transferExt, setTransferExt] = useState("1002");

  const phone = useSipPhone({
    extension: PRESETS[selected].extension,
    password: PRESETS[selected].password,
    wsUrl: "ws://localhost:8088/ws",
    domain: "localhost",
  });

  const handlePresetChange = (ext: "1001" | "1002") => {
    setSelected(ext);
    setTargetExt(PRESETS[ext].target);
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">ConnectX SIP.js Test Dialer</h1>
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${
              phone.status === "registered"
                ? "bg-emerald-500/20 text-emerald-400"
                : phone.status === "in_call"
                ? "bg-sky-500/20 text-sky-400"
                : phone.status === "ringing"
                ? "bg-amber-500/20 text-amber-400"
                : phone.status === "error"
                ? "bg-rose-500/20 text-rose-400"
                : "bg-slate-800 text-slate-400"
            }`}
          >
            {phone.onHold && phone.status === "in_call"
              ? "on hold"
              : phone.status.replace("_", " ")}
          </span>
        </div>

        {/* Select Extension */}
        <div className="space-y-2">
          <label className="text-xs uppercase tracking-wider text-slate-400">
            Select Local Extension
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(["1001", "1002"] as const).map((ext) => (
              <button
                key={ext}
                type="button"
                disabled={phone.status !== "disconnected" && phone.status !== "error"}
                onClick={() => handlePresetChange(ext)}
                className={`py-2 rounded-lg text-sm font-medium border transition ${
                  selected === ext
                    ? "bg-indigo-600 border-indigo-500 text-white"
                    : "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700"
                } disabled:opacity-50`}
              >
                {ext === "1001" ? "1001 (Abhay)" : "1002 (Neha)"}
              </button>
            ))}
          </div>
        </div>

        {/* Register Button */}
        <button
          type="button"
          onClick={phone.connect}
          disabled={phone.status !== "disconnected" && phone.status !== "error"}
          className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-sm font-medium transition"
        >
          {phone.status === "disconnected" || phone.status === "error"
            ? `Register ${selected} to Asterisk`
            : `Connected as ${selected}`}
        </button>

        {/* Incoming Call Banner */}
        {phone.status === "ringing" && phone.incomingCaller && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
            <p className="text-sm text-amber-300">
              Incoming call from <strong>{phone.incomingCaller}</strong>...
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={phone.accept}
                className="flex-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-medium"
              >
                Accept
              </button>
              <button
                type="button"
                onClick={phone.hangup}
                className="flex-1 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-sm font-medium"
              >
                Reject
              </button>
            </div>
          </div>
        )}

        {/* Dial Target */}
        <div className="flex gap-2">
          <input
            type="text"
            value={targetExt}
            onChange={(e) => setTargetExt(e.target.value)}
            placeholder="Target ext (e.g. 1002)"
            className="flex-1 rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <button
            type="button"
            onClick={() => phone.call(targetExt)}
            disabled={phone.status !== "registered"}
            className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-medium"
          >
            Call
          </button>
        </div>

        {/* Active Call Controls */}
        {(phone.status === "in_call" ||
          (phone.status === "ringing" && !phone.incomingCaller)) && (
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={phone.toggleMute}
                disabled={phone.status !== "in_call"}
                className={`flex-1 py-2 rounded-lg text-sm font-medium border ${
                  phone.muted
                    ? "bg-amber-600 border-amber-500 text-white"
                    : "bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
                }`}
              >
                {phone.muted ? "Unmute" : "Mute"}
              </button>
              <button
                type="button"
                onClick={phone.toggleHold}
                disabled={phone.status !== "in_call"}
                className={`flex-1 py-2 rounded-lg text-sm font-medium border ${
                  phone.onHold
                    ? "bg-sky-600 border-sky-500 text-white"
                    : "bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
                }`}
              >
                {phone.onHold ? "Resume" : "Hold"}
              </button>
              <button
                type="button"
                onClick={phone.hangup}
                className="flex-1 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-sm font-medium"
              >
                Hangup
              </button>
            </div>

            {phone.status === "in_call" && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={transferExt}
                  onChange={(e) => setTransferExt(e.target.value)}
                  placeholder="Transfer to ext (e.g. 1003)"
                  className="flex-1 rounded-lg bg-slate-800 border border-slate-700 px-3 py-1.5 text-sm outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => phone.transfer(transferExt)}
                  className="px-4 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-medium"
                >
                  Transfer
                </button>
              </div>
            )}
          </div>
        )}

        {phone.error && (
          <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg p-2.5">
            {phone.error}
          </p>
        )}
      </div>
    </main>
  );
}