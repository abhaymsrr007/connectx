"use client";

import { useEffect, useRef } from "react";

type ToneMode = "incoming" | "outgoing" | null;

export function useRingtone(mode: ToneMode) {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const stop = () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };

    if (!mode) {
      stop();
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    audioCtxRef.current = ctx;

    const playBeep = (freq: number, durationSec: number, volume = 0.08) => {
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + durationSec
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + durationSec);
    };

    const triggerPattern = () => {
      if (mode === "incoming") {
        // Double pleasant chime (incoming ringtone)
        playBeep(523.25, 0.25, 0.1); // C5
        setTimeout(() => playBeep(659.25, 0.35, 0.1), 220); // E5
      } else {
        // Soft single ringback tone (outgoing)
        playBeep(440, 0.4, 0.05); // A4
      }
    };

    triggerPattern();
    intervalRef.current = setInterval(
      triggerPattern,
      mode === "incoming" ? 2000 : 2500
    );

    return stop;
  }, [mode]);
}