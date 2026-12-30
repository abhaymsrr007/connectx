"use client";

interface CallPromptModalProps {
  mode: "incoming" | "outgoing";
  name: string;
  callType: "audio" | "video";
  onCancel?: () => void;
  onAccept?: () => void;
  onReject?: () => void;
}

export function CallPromptModal({
  mode,
  name,
  callType,
  onCancel,
  onAccept,
  onReject,
}: CallPromptModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl bg-[#111827] border border-[#1F2937] p-6 shadow-2xl flex flex-col items-center text-center gap-4">
        <div className="relative w-16 h-16 rounded-full bg-[#4F46E5]/20 border border-[#6366F1]/40 flex items-center justify-center text-[#8083FF]">
          <span className="absolute inset-0 rounded-full border border-[#6366F1] animate-ping opacity-40" />
          <span className="material-symbols-outlined text-[28px]">
            {callType === "video" ? "videocam" : "call"}
          </span>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-[#F9FAFB]">{name}</h3>
          <p className="text-sm text-[#9CA3AF]">
            {mode === "outgoing"
              ? `Ringing (${callType})...`
              : `Incoming ${callType} call...`}
          </p>
        </div>

        {mode === "outgoing" ? (
          <button
            type="button"
            onClick={onCancel}
            className="w-full py-2.5 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">
              call_end
            </span>
            Cancel
          </button>
        ) : (
          <div className="flex items-center gap-3 w-full pt-2">
            <button
              type="button"
              onClick={onReject}
              className="flex-1 py-2.5 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] text-white text-sm font-medium transition-colors"
            >
              Decline
            </button>
            <button
              type="button"
              onClick={onAccept}
              className="flex-1 py-2.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-sm font-medium transition-colors"
            >
              Accept
            </button>
          </div>
        )}
      </div>
    </div>
  );
}