"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// export interface SignalingMessage {
//   type: string;
//   from?: string;
//   to?: string;
//   call_id?: string;
//   call_type?: "audio" | "video";
//   caller_name?: string;
//   offer?: RTCSessionDescriptionInit;
//   answer?: RTCSessionDescriptionInit;
//   candidate?: RTCIceCandidateInit;
//   online_users?: string[];
//   user_id?: string;
//   status?: "online" | "offline";
// }

export interface SignalingMessage {
  type: string;
  from?: string;
  to?: string;
  call_id?: string;
  call_type?: "audio" | "video";
  caller_name?: string;
  offer?: RTCSessionDescriptionInit;
  answer?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
  online_users?: string[];
  user_id?: string;
  status?: "online" | "offline";
  body?: string;
  is_typing?: boolean;
  message?: {
    id: string;
    sender_id: string;
    receiver_id: string;
    body: string;
    is_read: boolean;
    created_at: string;
  };
}
const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000/api/v1/ws";

export function useSignaling(
  enabled: boolean,
  onMessage?: (msg: SignalingMessage) => void
) {
  const wsRef = useRef<WebSocket | null>(null);
  const onMessageRef = useRef(onMessage);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [connected, setConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());

  // Always keep latest callback without re-triggering WebSocket effect
  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    if (!enabled) {
      wsRef.current?.close();
      wsRef.current = null;
      setConnected(false);
      return;
    }

    let isUnmounted = false;

    const connect = () => {
      if (isUnmounted) return;

      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        if (isUnmounted) {
          ws.close();
          return;
        }
        setConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const data: SignalingMessage = JSON.parse(event.data);

          if (data.type === "presence_snapshot" && Array.isArray(data.online_users)) {
            setOnlineUsers(new Set(data.online_users));
            return;
          }

          if (data.type === "presence" && data.user_id) {
            setOnlineUsers((prev) => {
              const next = new Set(prev);
              if (data.status === "online") {
                next.add(data.user_id as string);
              } else {
                next.delete(data.user_id as string);
              }
              return next;
            });
            return;
          }

          onMessageRef.current?.(data);
        } catch (err) {
          console.error("Failed to parse signaling message:", err);
        }
      };

      ws.onclose = () => {
        if (isUnmounted) return;
        setConnected(false);
        wsRef.current = null;
        // Auto-reconnect after 2 seconds
        reconnectTimerRef.current = setTimeout(connect, 2000);
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      isUnmounted = true;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      wsRef.current?.close();
      wsRef.current = null;
      setConnected(false);
    };
  }, [enabled]);

  const sendSignal = useCallback((payload: SignalingMessage): boolean => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  return { connected, onlineUsers, sendSignal };
}