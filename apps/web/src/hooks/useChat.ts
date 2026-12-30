"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PeerInfo } from "@/components/RecentActivityCard";
import { SignalingMessage } from "@/hooks/useSignaling";
import { ChatMessage, messageApi } from "@/lib/api";

const PAGE_SIZE = 30;

export function useChat(
    currentUserId: string | undefined,
    sendSignal: (payload: SignalingMessage) => boolean
) {
    const [peer, setPeer] = useState<PeerInfo | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [loading, setLoading] = useState(false);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [isPeerTyping, setIsPeerTyping] = useState(false);
    const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});

    const peerRef = useRef<PeerInfo | null>(null);
    const userIdRef = useRef<string | undefined>(currentUserId);
    const offsetRef = useRef(0);
    const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        peerRef.current = peer;
    }, [peer]);

    useEffect(() => {
        userIdRef.current = currentUserId;
    }, [currentUserId]);

    const loadUnreadCounts = useCallback(() => {
        messageApi.unreadCounts().then(setUnreadCounts).catch(() => { });
    }, []);

    const handleIncomingMessage = useCallback(
        (incoming: ChatMessage) => {
            const activePeer = peerRef.current;
            const myId = userIdRef.current;

            if (
                activePeer &&
                (incoming.sender_id === activePeer.id ||
                    incoming.receiver_id === activePeer.id)
            ) {
                setMessages((prev) =>
                    prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
                );
                offsetRef.current += 1;
                if (myId && incoming.receiver_id === myId) {
                    setIsPeerTyping(false);
                    sendSignal({ type: "chat_read", to: incoming.sender_id });
                }
            } else if (myId && incoming.receiver_id === myId) {
                setUnreadCounts((prev) => ({
                    ...prev,
                    [incoming.sender_id]: (prev[incoming.sender_id] ?? 0) + 1,
                }));
            }
        },
        [sendSignal]
    );

    const handleReadReceipt = useCallback((fromUserId: string) => {
        const activePeer = peerRef.current;
        if (!activePeer || activePeer.id !== fromUserId) return;
        setMessages((prev) =>
            prev.map((m) =>
                m.receiver_id === fromUserId && !m.is_read ? { ...m, is_read: true } : m
            )
        );
    }, []);

    const handleTyping = useCallback((fromUserId: string, typing: boolean) => {
        const activePeer = peerRef.current;
        if (!activePeer || activePeer.id !== fromUserId) return;
        setIsPeerTyping(typing);
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        if (typing) {
            typingTimeoutRef.current = setTimeout(() => setIsPeerTyping(false), 3000);
        }
    }, []);

    const openChat = useCallback(
        async (target: PeerInfo) => {
            setPeer(target);
            setLoading(true);
            setIsPeerTyping(false);
            setUnreadCounts((prev) => ({ ...prev, [target.id]: 0 }));
            offsetRef.current = 0;

            try {
                const msgs = await messageApi.conversation(target.id, PAGE_SIZE, 0);
                setMessages(msgs);
                offsetRef.current = msgs.length;
                setHasMore(msgs.length === PAGE_SIZE);
                // Sender ko turant blue tick bhejne ke liye
                sendSignal({ type: "chat_read", to: target.id });
            } catch {
                setMessages([]);
                setHasMore(false);
            } finally {
                setLoading(false);
            }
        },
        [sendSignal]
    );

    const loadOlder = useCallback(async () => {
        const activePeer = peerRef.current;
        if (!activePeer || loadingOlder || !hasMore) return;
        setLoadingOlder(true);

        try {
            const older = await messageApi.conversation(
                activePeer.id,
                PAGE_SIZE,
                offsetRef.current
            );
            setMessages((prev) => {
                const existingIds = new Set(prev.map((m) => m.id));
                const unique = older.filter((m) => !existingIds.has(m.id));
                return [...unique, ...prev];
            });
            offsetRef.current += older.length;
            setHasMore(older.length === PAGE_SIZE);
        } finally {
            setLoadingOlder(false);
        }
    }, [loadingOlder, hasMore]);

    const sendMessage = useCallback(
        (body: string) => {
            if (!peer) return;
            sendSignal({ type: "chat_message", to: peer.id, body });
            sendSignal({ type: "chat_typing", to: peer.id, is_typing: false });
        },
        [peer, sendSignal]
    );

    const sendTyping = useCallback(
        (isTyping: boolean) => {
            if (!peer) return;
            sendSignal({ type: "chat_typing", to: peer.id, is_typing: isTyping });
        },
        [peer, sendSignal]
    );

    const closeChat = useCallback(() => {
        setPeer(null);
        setIsPeerTyping(false);
    }, []);

    return {
        peer,
        messages,
        loading,
        loadingOlder,
        hasMore,
        isPeerTyping,
        unreadCounts,
        loadUnreadCounts,
        handleIncomingMessage,
        handleReadReceipt,
        handleTyping,
        openChat,
        loadOlder,
        sendMessage,
        sendTyping,
        closeChat,
    };
}