"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChatMessage } from "@/lib/api";

export interface SignalingMessage {
  type: string;
  to?: string;
  from?: string;
  call_id?: string;
  call_type?: "audio" | "video";
  caller_name?: string;
  offer?: RTCSessionDescriptionInit;
  answer?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
  // Presence events
  user_id?: string;
  online_users?: string[];
  // Chat events
  body?: string;
  message?: ChatMessage;
  is_typing?: boolean;
}

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000/api/v1/ws";

export function useSignaling(
  enabled: boolean,
  onMessage: (msg: SignalingMessage) => void
) {
  const wsRef = useRef<WebSocket | null>(null);
  const onMessageRef = useRef(onMessage);

  const [connected, setConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());

  // Keep latest callback without forcing WebSocket reconnect
  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    if (!enabled) return;

    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("access_token")
        : null;

    const url = token ? `${WS_URL}?token=${encodeURIComponent(token)}` : WS_URL;
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as SignalingMessage;

        if (data.type === "presence_snapshot" && Array.isArray(data.online_users)) {
          setConnected(true);
          setOnlineUsers(new Set(data.online_users));
          return;
        }
        if (data.type === "presence_update" && data.user_id) {
          setOnlineUsers((prev) => {
            const next = new Set(prev);
            const payload = data as SignalingMessage & { status?: string };
            if (payload.status === "offline") {
              next.delete(data.user_id!);
            } else {
              next.add(data.user_id!);
            }
            return next;
          });
          return;
        }

        onMessageRef.current(data);
      } catch (err) {
        console.warn("Invalid WS message:", err);
      }
    };

    ws.onclose = () => {
      setConnected(false);
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
    };

    ws.onerror = () => {
      ws.close();
    };

    return () => {
      ws.onopen = null;
      ws.onmessage = null;
      ws.onclose = null;
      ws.onerror = null;
      ws.close();
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
      setConnected(false);
    };
  }, [enabled]); // ONLY [enabled] — prevents duplicate WS connections

  const sendSignal = useCallback((payload: SignalingMessage): boolean => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      return false;
    }
    ws.send(JSON.stringify(payload));
    return true;
  }, []);

  return { connected, onlineUsers, sendSignal };
}