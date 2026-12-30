// "use client";

// import { useCallback, useRef, useState } from "react";
// import { SignalingMessage } from "@/hooks/useSignaling";

// const ICE_SERVERS: RTCConfiguration = {
//     iceServers: [
//         { urls: "stun:stun.l.google.com:19302" },
//         { urls: "stun:stun1.l.google.com:19302" },
//     ],
// };

// export function useWebRTC(
//   sendSignal: (payload: SignalingMessage) => boolean
// ) {
//     const pcRef = useRef<RTCPeerConnection | null>(null);
//     const localStreamRef = useRef<MediaStream | null>(null);
//     const remoteUserIdRef = useRef<string | null>(null);

//     const [localStream, setLocalStream] = useState<MediaStream | null>(null);
//     const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
//     const [inCall, setInCall] = useState(false);
//     const [muted, setMuted] = useState(false);
//     const [cameraOff, setCameraOff] = useState(false);

//     const cleanup = useCallback(() => {
//         pcRef.current?.close();
//         pcRef.current = null;

//         localStreamRef.current?.getTracks().forEach((track) => track.stop());
//         localStreamRef.current = null;

//         remoteUserIdRef.current = null;
//         setLocalStream(null);
//         setRemoteStream(null);
//         setInCall(false);
//         setMuted(false);
//         setCameraOff(false);
//     }, []);

//     const createPeerConnection = useCallback(
//         async (targetUserId: string, callType: "audio" | "video") => {
//             remoteUserIdRef.current = targetUserId;

//             const stream = await navigator.mediaDevices.getUserMedia({
//                 audio: true,
//                 video: callType === "video",
//             });
//             localStreamRef.current = stream;
//             setLocalStream(stream);

//             const pc = new RTCPeerConnection(ICE_SERVERS);
//             pcRef.current = pc;

//             stream.getTracks().forEach((track) => pc.addTrack(track, stream));

//             const inboundStream = new MediaStream();
//             setRemoteStream(inboundStream);

//             pc.ontrack = (event) => {
//                 event.streams[0]?.getTracks().forEach((track) => {
//                     inboundStream.addTrack(track);
//                 });
//                 setRemoteStream(new MediaStream(inboundStream.getTracks()));
//             };

//             pc.onicecandidate = (event) => {
//                 if (event.candidate && remoteUserIdRef.current) {
//                     sendSignal({
//                         type: "ice_candidate",
//                         to: remoteUserIdRef.current,
//                         candidate: event.candidate.toJSON(),
//                     });
//                 }
//             };

//             setInCall(true);
//             return pc;
//         },
//         [sendSignal]
//     );

//     // Caller side: call accept hone ke baad offer bhejega
//     const startOffer = useCallback(
//         async (targetUserId: string, callType: "audio" | "video") => {
//             const pc = await createPeerConnection(targetUserId, callType);
//             const offer = await pc.createOffer();
//             await pc.setLocalDescription(offer);
//             sendSignal({
//                 type: "webrtc_offer",
//                 to: targetUserId,
//                 offer,
//                 call_type: callType,
//             });
//         },
//         [createPeerConnection, sendSignal]
//     );

//     // Receiver side: offer aane par answer bhejega
//     const handleOffer = useCallback(
//         async (
//             fromUserId: string,
//             offer: RTCSessionDescriptionInit,
//             callType: "audio" | "video"
//         ) => {
//             const pc = await createPeerConnection(fromUserId, callType);
//             await pc.setRemoteDescription(new RTCSessionDescription(offer));
//             const answer = await pc.createAnswer();
//             await pc.setLocalDescription(answer);
//             sendSignal({
//                 type: "webrtc_answer",
//                 to: fromUserId,
//                 answer,
//             });
//         },
//         [createPeerConnection, sendSignal]
//     );

//     const handleAnswer = useCallback(async (answer: RTCSessionDescriptionInit) => {
//         if (pcRef.current) {
//             await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer));
//         }
//     }, []);

//     const handleIceCandidate = useCallback(
//         async (candidate: RTCIceCandidateInit) => {
//             if (pcRef.current && candidate) {
//                 try {
//                     await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
//                 } catch {
//                     // Ignore late ICE candidates after close
//                 }
//             }
//         },
//         []
//     );

//     const toggleMute = useCallback(() => {
//         const audioTrack = localStreamRef.current?.getAudioTracks()[0];
//         if (audioTrack) {
//             audioTrack.enabled = !audioTrack.enabled;
//             setMuted(!audioTrack.enabled);
//         }
//     }, []);

//     const toggleCamera = useCallback(() => {
//         const videoTrack = localStreamRef.current?.getVideoTracks()[0];
//         if (videoTrack) {
//             videoTrack.enabled = !videoTrack.enabled;
//             setCameraOff(!videoTrack.enabled);
//         }
//     }, []);

//     const endCall = useCallback(
//         (callId?: string | null) => {
//             if (remoteUserIdRef.current) {
//                 sendSignal({
//                     type: "call_ended",
//                     to: remoteUserIdRef.current,
//                     ...(callId ? { call_id: callId } : {}),
//                 });
//             }
//             cleanup();
//         },
//         [cleanup, sendSignal]
//     );

//     return {
//         localStream,
//         remoteStream,
//         inCall,
//         muted,
//         cameraOff,
//         startOffer,
//         handleOffer,
//         handleAnswer,
//         handleIceCandidate,
//         toggleMute,
//         toggleCamera,
//         endCall,
//         cleanup,
//     };
// }




"use client";

import { useCallback, useRef, useState } from "react";
import { SignalingMessage } from "@/hooks/useSignaling";

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

export function useWebRTC(
  sendSignal: (payload: SignalingMessage) => boolean
) {
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const peerIdRef = useRef<string | null>(null);
  const callTypeRef = useRef<"audio" | "video">("video");
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);

  const [inCall, setInCall] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);

  const cleanup = useCallback(() => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    remoteStreamRef.current = null;
    peerIdRef.current = null;
    pendingCandidatesRef.current = [];
    setLocalStream(null);
    setRemoteStream(null);
    setInCall(false);
    setMuted(false);
    setCameraOff(false);
    setScreenSharing(false);
  }, []);

  /**
   * Camera busy (NotReadableError) ya missing device hone par
   * gracefully audio-only / receive-only mode mein fallback karta hai.
   */
  const acquireMedia = useCallback(async (callType: "audio" | "video") => {
    if (callType === "video") {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        return { stream, cameraFallback: false };
      } catch (err) {
        const name = err instanceof DOMException ? err.name : "";
        if (
          name === "NotReadableError" ||
          name === "NotFoundError" ||
          name === "OverconstrainedError"
        ) {
          console.warn(
            `Camera unavailable (${name}), falling back to audio-only.`
          );
          try {
            const audioOnly = await navigator.mediaDevices.getUserMedia({
              video: false,
              audio: true,
            });
            return { stream: audioOnly, cameraFallback: true };
          } catch {
            return { stream: new MediaStream(), cameraFallback: true };
          }
        }
        throw err;
      }
    }

    try {
      const audioOnly = await navigator.mediaDevices.getUserMedia({
        video: false,
        audio: true,
      });
      return { stream: audioOnly, cameraFallback: true };
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotReadableError" || name === "NotFoundError") {
        return { stream: new MediaStream(), cameraFallback: true };
      }
      throw err;
    }
  }, []);

  const createPeerConnection = useCallback(
    (peerId: string) => {
      const pc = new RTCPeerConnection(ICE_SERVERS);
      pcRef.current = pc;
      peerIdRef.current = peerId;

      const remote = new MediaStream();
      remoteStreamRef.current = remote;
      setRemoteStream(remote);

      pc.ontrack = (event) => {
        event.streams[0]?.getTracks().forEach((track) => {
          remote.addTrack(track);
        });
        // Re-trigger React state with updated MediaStream reference
        setRemoteStream(new MediaStream(remote.getTracks()));
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignal({
            type: "ice_candidate",
            to: peerId,
            candidate: event.candidate.toJSON(),
          });
        }
      };

      return pc;
    },
    [sendSignal]
  );

  const flushPendingCandidates = useCallback(async (pc: RTCPeerConnection) => {
    const queue = pendingCandidatesRef.current;
    pendingCandidatesRef.current = [];
    for (const candidate of queue) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.warn("ICE candidate error:", err);
      }
    }
  }, []);

  const startOffer = useCallback(
    async (peerId: string, callType: "audio" | "video") => {
      callTypeRef.current = callType;
      const { stream, cameraFallback } = await acquireMedia(callType);
      localStreamRef.current = stream;
      setLocalStream(stream);
      setCameraOff(cameraFallback || stream.getVideoTracks().length === 0);

      const pc = createPeerConnection(peerId);
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      // Audio-only fallback mein bhi remote video receive karne ke liye
      if (stream.getVideoTracks().length === 0 && callType === "video") {
        pc.addTransceiver("video", { direction: "recvonly" });
      }

      setInCall(true);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      sendSignal({
        type: "webrtc_offer",
        to: peerId,
        call_type: callType,
        offer,
      });
    },
    [acquireMedia, createPeerConnection, sendSignal]
  );

  const handleOffer = useCallback(
    async (
      peerId: string,
      offer: RTCSessionDescriptionInit,
      callType: "audio" | "video"
    ) => {
      callTypeRef.current = callType;
      const { stream, cameraFallback } = await acquireMedia(callType);
      localStreamRef.current = stream;
      setLocalStream(stream);
      setCameraOff(cameraFallback || stream.getVideoTracks().length === 0);

      const pc = createPeerConnection(peerId);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      await flushPendingCandidates(pc);

      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      setInCall(true);

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      sendSignal({
        type: "webrtc_answer",
        to: peerId,
        answer,
      });
    },
    [acquireMedia, createPeerConnection, flushPendingCandidates, sendSignal]
  );

  const handleAnswer = useCallback(
    async (answer: RTCSessionDescriptionInit) => {
      const pc = pcRef.current;
      if (!pc) return;
      await pc.setRemoteDescription(new RTCSessionDescription(answer));
      await flushPendingCandidates(pc);
    },
    [flushPendingCandidates]
  );

  const handleIceCandidate = useCallback(
    async (candidate: RTCIceCandidateInit) => {
      const pc = pcRef.current;
      if (!pc || !pc.remoteDescription) {
        pendingCandidatesRef.current.push(candidate);
        return;
      }
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    },
    []
  );

  const toggleMute = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const nextMuted = !muted;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = !nextMuted;
    });
    setMuted(nextMuted);
  }, [muted]);

  const toggleCamera = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream || stream.getVideoTracks().length === 0) return;
    const nextOff = !cameraOff;
    stream.getVideoTracks().forEach((t) => {
      t.enabled = !nextOff;
    });
    setCameraOff(nextOff);
  }, [cameraOff]);

  const stopScreenShare = useCallback(async () => {
    const pc = pcRef.current;
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }

    const camTrack = localStreamRef.current?.getVideoTracks()[0] ?? null;
    const videoSender = pc
      ?.getSenders()
      .find((s) => s.track?.kind === "video");

    if (videoSender && camTrack) {
      await videoSender.replaceTrack(camTrack);
    }

    setLocalStream(localStreamRef.current);
    setScreenSharing(false);
  }, []);

  const toggleScreenShare = useCallback(async () => {
    const pc = pcRef.current;
    if (!pc) return;

    if (screenSharing) {
      await stopScreenShare();
      return;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      const screenTrack = displayStream.getVideoTracks()[0];
      if (!screenTrack) return;

      screenStreamRef.current = displayStream;

      const videoSender = pc
        .getSenders()
        .find((s) => s.track?.kind === "video");
      if (videoSender) {
        await videoSender.replaceTrack(screenTrack);
      } else {
        pc.addTrack(screenTrack, displayStream);
      }

      // Preview mein shared screen dikhane ke liye
      setLocalStream(displayStream);
      setScreenSharing(true);

      // Browser ke "Stop sharing" button par handle karo
      screenTrack.onended = () => {
        stopScreenShare().catch(() => {});
      };
    } catch {
      // User ne screen share dialog cancel kiya
    }
  }, [screenSharing, stopScreenShare]);

  const endCall = useCallback(
    (callId?: string | null) => {
      if (peerIdRef.current) {
        sendSignal({
          type: "call_ended",
          to: peerIdRef.current,
          ...(callId ? { call_id: callId } : {}),
        });
      }
      cleanup();
    },
    [sendSignal, cleanup]
  );

  return {
    inCall,
    localStream,
    remoteStream,
    muted,
    cameraOff,
    screenSharing,
    startOffer,
    handleOffer,
    handleAnswer,
    handleIceCandidate,
    toggleMute,
    toggleCamera,
    toggleScreenShare,
    endCall,
    cleanup,
  };
}