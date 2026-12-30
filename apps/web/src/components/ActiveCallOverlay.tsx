"use client";

import { useEffect, useRef, useState } from "react";

interface ActiveCallOverlayProps {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  muted: boolean;
  cameraOff: boolean;
  screenSharing: boolean;
  onToggleMute: () => void;
  onToggleCamera: () => void;
  onToggleScreenShare: () => void;
  onEndCall: () => void;
}

function formatElapsed(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const secs = (totalSeconds % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
}

export function ActiveCallOverlay({
  localStream,
  remoteStream,
  muted,
  cameraOff,
  screenSharing,
  onToggleMute,
  onToggleCamera,
  onToggleScreenShare,
  onEndCall,
}: ActiveCallOverlayProps) {
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream, cameraOff, screenSharing]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  const showLocalVideo =
    localStream &&
    (screenSharing || (!cameraOff && localStream.getVideoTracks().length > 0));

  return (
    <div className="fixed inset-0 z-50 bg-[#0B0F19] flex flex-col">
      {/* Live Call Timer */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1 rounded-full bg-black/50 backdrop-blur-sm border border-white/10 text-xs font-mono text-white tracking-wider">
        {formatElapsed(elapsed)}
      </div>

      {/* Remote Video (Full Screen) */}
      <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden">
        {remoteStream ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-[#9CA3AF]">
            <span className="material-symbols-outlined text-[40px] animate-pulse text-[#6366F1]">
              person
            </span>
            <p className="text-sm">Waiting for remote video...</p>
          </div>
        )}

        {/* Local Video / Screen Share Preview (Bottom Right PiP) */}
        <div className="absolute bottom-4 right-4 w-36 h-24 sm:w-44 sm:h-28 rounded-xl overflow-hidden border border-[#1F2937] bg-[#111827] shadow-2xl">
          {showLocalVideo ? (
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${
                screenSharing ? "" : "scale-x-[-1]"
              }`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#9CA3AF]">
              <span className="material-symbols-outlined text-[24px]">
                videocam_off
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Call Controls Bar */}
      <div className="h-20 bg-[#0B0F19] border-t border-[#1F2937] flex items-center justify-center gap-4 px-4">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? "Unmute microphone" : "Mute microphone"}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
            muted
              ? "bg-[#EF4444]/20 border border-[#EF4444]/50 text-[#FFB3AD]"
              : "bg-[#161E2E] hover:bg-[#1B2436] border border-[#1F2937] text-[#F9FAFB]"
          }`}
        >
          <span className="material-symbols-outlined text-[22px]">
            {muted ? "mic_off" : "mic"}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleCamera}
          aria-label={cameraOff ? "Turn on camera" : "Turn off camera"}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
            cameraOff
              ? "bg-[#EF4444]/20 border border-[#EF4444]/50 text-[#FFB3AD]"
              : "bg-[#161E2E] hover:bg-[#1B2436] border border-[#1F2937] text-[#F9FAFB]"
          }`}
        >
          <span className="material-symbols-outlined text-[22px]">
            {cameraOff ? "videocam_off" : "videocam"}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleScreenShare}
          aria-label={screenSharing ? "Stop screen share" : "Share screen"}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
            screenSharing
              ? "bg-[#4F46E5] border border-[#6366F1] text-white"
              : "bg-[#161E2E] hover:bg-[#1B2436] border border-[#1F2937] text-[#F9FAFB]"
          }`}
        >
          <span className="material-symbols-outlined text-[22px]">
            {screenSharing ? "stop_screen_share" : "screen_share"}
          </span>
        </button>

        <button
          type="button"
          onClick={onEndCall}
          className="h-12 px-6 rounded-full bg-[#EF4444] hover:bg-[#DC2626] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">
            call_end
          </span>
          End
        </button>
      </div>
    </div>
  );
}