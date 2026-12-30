"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
    Invitation,
    Inviter,
    Registerer,
    RegistererState,
    Session,
    SessionState,
    UserAgent,
} from "sip.js";

export type SipStatus =
    | "disconnected"
    | "connecting"
    | "registered"
    | "ringing"
    | "in_call"
    | "error";

interface UseSipPhoneOptions {
    extension: string; // e.g., "1001"
    password: string;  // e.g., "connectx1001"
    wsUrl?: string;    // default: ws://localhost:8088/ws
    domain?: string;   // default: localhost
}

export function useSipPhone({
    extension,
    password,
    wsUrl = "ws://localhost:8088/ws",
    domain = "localhost",
}: UseSipPhoneOptions) {
    const [status, setStatus] = useState<SipStatus>("disconnected");
    const [muted, setMuted] = useState(false);
    const [incomingCaller, setIncomingCaller] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [onHold, setOnHold] = useState(false);

    const userAgentRef = useRef<UserAgent | null>(null);
    const registererRef = useRef<Registerer | null>(null);
    const sessionRef = useRef<Session | null>(null);
    const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

    // Remote audio attach karne ke liye helper
    const attachRemoteAudio = useCallback((session: Session) => {
        const sdh = session.sessionDescriptionHandler as any;
        const pc: RTCPeerConnection | undefined = sdh?.peerConnection;
        if (!pc) return;

        const stream = new MediaStream();
        pc.getReceivers().forEach((receiver) => {
            if (receiver.track) stream.addTrack(receiver.track);
        });

        if (!remoteAudioRef.current) {
            const audio = document.createElement("audio");
            audio.autoplay = true;
            remoteAudioRef.current = audio;
        }
        remoteAudioRef.current.srcObject = stream;
        remoteAudioRef.current.play().catch(() => { });
    }, []);

    const bindSessionState = useCallback(
        (session: Session) => {
            sessionRef.current = session;
            session.stateChange.addListener((state) => {
                if (state === SessionState.Establishing) {
                    setIncomingCaller(null);
                } else if (state === SessionState.Established) {
                    setStatus("in_call");
                    setIncomingCaller(null);
                    attachRemoteAudio(session);
                } else if (state === SessionState.Terminated) {
                    sessionRef.current = null;
                    setMuted(false);
                    setOnHold(false);
                    setIncomingCaller(null);
                    setStatus("registered");
                }
            })
        },
        [attachRemoteAudio]
    );

    // Register to Asterisk
    const connect = useCallback(async () => {
        if (userAgentRef.current) return;
        setError(null);
        setStatus("connecting");

        try {
            const uri = UserAgent.makeURI(`sip:${extension}@${domain}`);
            if (!uri) throw new Error("Invalid SIP URI");

            const ua = new UserAgent({
                uri,
                authorizationUsername: extension,
                authorizationPassword: password,
                transportOptions: {
                    server: wsUrl,
                },
                delegate: {
                    onInvite(invitation: Invitation) {
                        setIncomingCaller(invitation.remoteIdentity.uri.user || "Unknown");
                        setStatus("ringing");
                        bindSessionState(invitation);
                    },
                },
            });

            const registerer = new Registerer(ua);
            registerer.stateChange.addListener((state) => {
                if (state === RegistererState.Registered) setStatus("registered");
                if (state === RegistererState.Unregistered) setStatus("disconnected");
            });

            userAgentRef.current = ua;
            registererRef.current = registerer;

            await ua.start();
            await registerer.register();
        } catch (err: any) {
            setError(err?.message || "SIP connection failed");
            setStatus("error");
        }
    }, [extension, password, wsUrl, domain, bindSessionState]);

    // Outgoing call (e.g., dial "1002")
    const call = useCallback(
        async (targetExt: string) => {
            const ua = userAgentRef.current;
            if (!ua) {
                setError("SIP not registered yet.");
                return;
            }
            const target = UserAgent.makeURI(`sip:${targetExt}@${domain}`);
            if (!target) {
                setError("Invalid target extension");
                return;
            }
            const inviter = new Inviter(ua, target, {
                sessionDescriptionHandlerOptions: {
                    constraints: { audio: true, video: false },
                },
            });
            setStatus("ringing");
            bindSessionState(inviter);
            await inviter.invite();
        },
        [domain, bindSessionState]
    );

    // Accept incoming call
    //   const accept = useCallback(async () => {
    //     const session = sessionRef.current;
    //     if (session && session instanceof Invitation) {
    //       await session.accept({
    //         sessionDescriptionHandlerOptions: {
    //           constraints: { audio: true, video: false },
    //         },
    //       });
    //     }
    //   }, []);

    // Accept incoming call
    const accept = useCallback(async () => {
        const session = sessionRef.current;
        if (
            !session ||
            !(session instanceof Invitation) ||
            session.state !== SessionState.Initial
        ) {
            return;
        }

        try {
            await session.accept({
                sessionDescriptionHandlerOptions: {
                    constraints: { audio: true, video: false },
                },
            });
        } catch (err: any) {
            setError(err?.message || "Failed to accept call");
        }
    }, []);

    // Reject or Hangup
    const hangup = useCallback(async () => {
        const session = sessionRef.current;
        if (!session) return;

        if (session instanceof Invitation && session.state === SessionState.Initial) {
            await session.reject();
        } else if (session.state === SessionState.Established) {
            await session.bye();
        } else if (session instanceof Inviter) {
            await session.cancel();
        }
    }, []);

    // Mute / Unmute mic
    const toggleMute = useCallback(() => {
        const session = sessionRef.current;
        if (!session) return;
        const sdh = session.sessionDescriptionHandler as any;
        const pc: RTCPeerConnection | undefined = sdh?.peerConnection;
        if (!pc) return;

        const nextMuted = !muted;
        pc.getSenders().forEach((sender) => {
            if (sender.track && sender.track.kind === "audio") {
                sender.track.enabled = !nextMuted;
            }
        });
        setMuted(nextMuted);
    }, [muted]);

    // Hold / Resume call (SIP re-INVITE)
    const toggleHold = useCallback(async () => {
        const session = sessionRef.current;
        if (!session || session.state !== SessionState.Established) return;

        const nextHold = !onHold;
        try {
            await session.invite({
                sessionDescriptionHandlerOptions: {
                    hold: nextHold,
                } as any,
            });

            // Local audio track bhi pause/resume kar do cleanly
            const sdh = session.sessionDescriptionHandler as any;
            const pc: RTCPeerConnection | undefined = sdh?.peerConnection;
            if (pc) {
                pc.getSenders().forEach((sender) => {
                    if (sender.track && sender.track.kind === "audio") {
                        sender.track.enabled = nextHold ? false : !muted;
                    }
                });
            }

            setOnHold(nextHold);
        } catch (err: any) {
            setError(err?.message || "Failed to toggle hold");
        }
    }, [onHold, muted]);


    // Blind Transfer (SIP REFER) -> e.g., transfer("1003")
    const transfer = useCallback(
        async (targetExt: string) => {
            const session = sessionRef.current;
            if (!session || session.state !== SessionState.Established) {
                setError("No active call to transfer.");
                return;
            }

            const trimmed = targetExt.trim();
            if (!trimmed) {
                setError("Enter a valid extension to transfer.");
                return;
            }

            const target = UserAgent.makeURI(`sip:${trimmed}@${domain}`);
            if (!target) {
                setError("Invalid transfer target URI.");
                return;
            }

            try {
                await session.refer(target);
            } catch (err: any) {
                setError(err?.message || "Failed to transfer call");
            }
        },
        [domain]
    );

    useEffect(() => {
        return () => {
            registererRef.current?.unregister().catch(() => { });
            userAgentRef.current?.stop().catch(() => { });
            userAgentRef.current = null;
        };
    }, []);

    return {
        status,
        muted,
        onHold,
        incomingCaller,
        error,
        connect,
        call,
        accept,
        hangup,
        toggleMute,
        toggleHold,
        transfer,
    };
}