"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRingtone } from "@/hooks/useRingtone";
import { SignalingMessage, useSignaling } from "@/hooks/useSignaling";
import { useWebRTC } from "@/hooks/useWebRTC";
import { ChatMessage, User } from "@/lib/api";

interface IncomingCall {
    from: string;
    callerName: string;
    callType: "audio" | "video";
    callId?: string;
}

interface OutgoingCall {
    to: string;
    targetName: string;
    callType: "audio" | "video";
}

function getMediaErrorMessage(err: unknown): string {
    const name = err instanceof Error ? err.name : "";
    return name === "NotReadableError"
        ? "Camera is already in use by another window/app."
        : "Camera/Microphone permission denied.";
}

export function useDashboardRealtime(
    user: User | null,
    onHistoryChange: () => void,
    onChatMessage: (msg: ChatMessage) => void,
    onChatRead?: (fromUserId: string) => void,
    onChatTyping?: (fromUserId: string, isTyping: boolean) => void
) {
    const [incomingCall, setIncomingCall] = useState<IncomingCall | null>(null);
    const [outgoingCall, setOutgoingCall] = useState<OutgoingCall | null>(null);
    const [callNotice, setCallNotice] = useState<string | null>(null);

    const activeCallTypeRef = useRef<"audio" | "video">("video");
    const activeCallIdRef = useRef<string | null>(null);
    const webrtcRef = useRef<ReturnType<typeof useWebRTC> | null>(null);

    useRingtone(incomingCall ? "incoming" : outgoingCall ? "outgoing" : null);

    const handleSignal = useCallback(
        (msg: SignalingMessage) => {
            const rtc = webrtcRef.current;

            switch (msg.type) {
                case "call_created":
                    if (msg.call_id) activeCallIdRef.current = msg.call_id;
                    break;
                case "call_invite":
                    if (msg.from) {
                        setIncomingCall({
                            from: msg.from,
                            callerName: msg.caller_name || "Unknown user",
                            callType: msg.call_type === "audio" ? "audio" : "video",
                            callId: msg.call_id,
                        });
                    }
                    break;
                case "call_accepted":
                    setOutgoingCall(null);
                    if (msg.call_id) activeCallIdRef.current = msg.call_id;
                    if (msg.from && rtc) {
                        setCallNotice("Connecting media stream...");
                        rtc
                            .startOffer(msg.from, activeCallTypeRef.current)
                            .catch((err) => setCallNotice(getMediaErrorMessage(err)));
                    }
                    break;
                case "call_rejected":
                case "user_offline":
                    setOutgoingCall(null);
                    activeCallIdRef.current = null;
                    setCallNotice(
                        msg.type === "call_rejected"
                            ? "Call was declined."
                            : "User is currently offline."
                    );
                    onHistoryChange();
                    break;
                case "webrtc_offer":
                    if (msg.from && msg.offer && rtc) {
                        rtc
                            .handleOffer(
                                msg.from,
                                msg.offer,
                                msg.call_type === "audio" ? "audio" : "video"
                            )
                            .catch((err) => setCallNotice(getMediaErrorMessage(err)));
                    }
                    break;
                case "webrtc_answer":
                    if (msg.answer && rtc) {
                        setCallNotice(null);
                        rtc.handleAnswer(msg.answer).catch(() => { });
                    }
                    break;
                case "ice_candidate":
                    if (msg.candidate && rtc) {
                        rtc.handleIceCandidate(msg.candidate).catch(() => { });
                    }
                    break;
                case "call_ended":
                    setOutgoingCall(null);
                    setIncomingCall(null);
                    activeCallIdRef.current = null;
                    rtc?.cleanup();
                    setCallNotice("Call ended.");
                    onHistoryChange();
                    break;
                case "chat_message":
                    if (msg.message) onChatMessage(msg.message);
                    break;
                case "chat_read":
                    if (msg.from) onChatRead?.(msg.from);
                    break;
                case "chat_typing":
                    if (msg.from) onChatTyping?.(msg.from, Boolean(msg.is_typing));
                    break;
            }
        },
        [onHistoryChange, onChatMessage]
    );

    const signaling = useSignaling(Boolean(user), handleSignal);
    const webrtc = useWebRTC(signaling.sendSignal);

    useEffect(() => {
        webrtcRef.current = webrtc;
    }, [webrtc]);

    // 30s auto-timeout for unanswered outgoing calls
    useEffect(() => {
        if (!outgoingCall || webrtc.inCall) return;
        const timeout = setTimeout(() => {
            signaling.sendSignal({
                type: "call_ended",
                to: outgoingCall.to,
                ...(activeCallIdRef.current ? { call_id: activeCallIdRef.current } : {}),
            });
            activeCallIdRef.current = null;
            setOutgoingCall(null);
            setCallNotice(`No answer from ${outgoingCall.targetName}.`);
            setTimeout(onHistoryChange, 300);
        }, 30_000);
        return () => clearTimeout(timeout);
    }, [outgoingCall, webrtc.inCall, signaling.sendSignal, onHistoryChange]);

    const startCall = useCallback(
        (target: { id: string; full_name: string }, callType: "audio" | "video") => {
            if (!user) return;
            activeCallTypeRef.current = callType;
            activeCallIdRef.current = null;
            setCallNotice(null);
            const sent = signaling.sendSignal({
                type: "call_invite",
                to: target.id,
                call_type: callType,
                caller_name: user.full_name,
            });
            if (sent) {
                setOutgoingCall({ to: target.id, targetName: target.full_name, callType });
            } else {
                setCallNotice("Signaling server not connected yet.");
            }
        },
        [user, signaling.sendSignal]
    );

    const cancelOutgoingCall = useCallback(() => {
        if (!outgoingCall) return;
        signaling.sendSignal({
            type: "call_ended",
            to: outgoingCall.to,
            ...(activeCallIdRef.current ? { call_id: activeCallIdRef.current } : {}),
        });
        activeCallIdRef.current = null;
        setOutgoingCall(null);
        setTimeout(onHistoryChange, 300);
    }, [outgoingCall, signaling.sendSignal, onHistoryChange]);

    const acceptCall = useCallback(() => {
        if (!incomingCall) return;
        activeCallTypeRef.current = incomingCall.callType;
        activeCallIdRef.current = incomingCall.callId ?? null;
        signaling.sendSignal({
            type: "call_accepted",
            to: incomingCall.from,
            call_id: incomingCall.callId,
        });
        setCallNotice(`Accepted ${incomingCall.callType} call from ${incomingCall.callerName}`);
        setIncomingCall(null);
    }, [incomingCall, signaling.sendSignal]);

    const rejectCall = useCallback(() => {
        if (!incomingCall) return;
        signaling.sendSignal({
            type: "call_rejected",
            to: incomingCall.from,
            call_id: incomingCall.callId,
        });
        setIncomingCall(null);
        onHistoryChange();
    }, [incomingCall, signaling.sendSignal, onHistoryChange]);

    const handleEndCall = useCallback(() => {
        const callId = activeCallIdRef.current;
        activeCallIdRef.current = null;
        webrtc.endCall(callId);
        setTimeout(onHistoryChange, 300);
    }, [webrtc, onHistoryChange]);

    return {
        connected: signaling.connected,
        onlineUsers: signaling.onlineUsers,
        sendSignal: signaling.sendSignal,
        webrtc,
        incomingCall,
        outgoingCall,
        callNotice,
        setCallNotice,
        startCall,
        cancelOutgoingCall,
        acceptCall,
        rejectCall,
        handleEndCall,
    };
}