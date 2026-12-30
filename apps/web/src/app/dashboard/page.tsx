// "use client";

// import { useRouter } from "next/navigation";
// import { useCallback, useEffect, useRef, useState } from "react";
// import { ActiveCallOverlay } from "@/components/ActiveCallOverlay";
// import { AppShell } from "@/components/AppShell";
// import { CallPromptModal } from "@/components/CallPromptModal";
// import { ChatDrawer } from "@/components/ChatDrawer";
// import { PeopleSearchList } from "@/components/PeopleSearchList";
// import { RecentActivityCard } from "@/components/RecentActivityCard";
// import { useCallHistory } from "@/hooks/useCallHistory";
// import { useChat } from "@/hooks/useChat";
// import { useDashboardRealtime } from "@/hooks/useDashboardRealtime";
// import { ChatMessage, User, userApi } from "@/lib/api";

// export default function DashboardPage() {
//   const router = useRouter();
//   const [user, setUser] = useState<User | null>(null);
//   const [loading, setLoading] = useState(true);
//   const [searchQuery, setSearchQuery] = useState("");
//   const [searchResults, setSearchResults] = useState<User[]>([]);
//   const [searching, setSearching] = useState(false);

//   const history = useCallHistory();
//   const chatHandlerRef = useRef<(msg: ChatMessage) => void>(() => { });
//   const refreshHistory = useCallback(() => history.load(false), [history.load]);
//   const onChatMessage = useCallback(
//     (msg: ChatMessage) => chatHandlerRef.current(msg),
//     []
//   );

//   const rt = useDashboardRealtime(user, refreshHistory, onChatMessage);
//   const chat = useChat(user?.id, rt.sendSignal);

//   useEffect(() => {
//     chatHandlerRef.current = chat.handleIncomingMessage;
//   }, [chat.handleIncomingMessage]);

//   useEffect(() => {
//     userApi
//       .me()
//       .then((me) => {
//         setUser(me);
//         refreshHistory();
//         chat.loadUnreadCounts();
//       })
//       .catch(() => router.replace("/login"))
//       .finally(() => setLoading(false));
//   }, [router, refreshHistory, chat.loadUnreadCounts]);

//   useEffect(() => {
//     const q = searchQuery.trim();
//     if (!q) return setSearchResults([]);
//     const timer = setTimeout(async () => {
//       setSearching(true);
//       try {
//         setSearchResults(await userApi.search(q));
//       } catch {
//         setSearchResults([]);
//       } finally {
//         setSearching(false);
//       }
//     }, 250);
//     return () => clearTimeout(timer);
//   }, [searchQuery]);

//   if (loading || !user) {
//     return (
//       <div className="min-h-screen bg-[#0B0F19] flex items-center justify-center text-sm text-[#9CA3AF]">
//         Loading ConnectX...
//       </div>
//     );
//   }

//   return (
//     <AppShell
//       user={user}
//       topBarContent={
//         <div className="relative flex items-center">
//           <span className="material-symbols-outlined text-[18px] text-[#9CA3AF] absolute left-3 pointer-events-none">
//             search
//           </span>
//           <input
//             type="search"
//             value={searchQuery}
//             onChange={(e) => setSearchQuery(e.target.value)}
//             placeholder="Search users by username or email..."
//             className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-[#F9FAFB] placeholder-[#9CA3AF] text-sm focus:border-[#6366F1] focus:ring-1 focus:ring-[#6366F1] focus:outline-none"
//           />
//         </div>
//       }
//     >
//       <div className="flex flex-col gap-6">
//         {rt.callNotice && (
//           <div className="rounded-lg bg-[#4F46E5]/15 border border-[#6366F1]/40 px-4 py-2.5 flex items-center justify-between text-sm text-[#F9FAFB]">
//             <span>{rt.callNotice}</span>
//             <button
//               type="button"
//               onClick={() => rt.setCallNotice(null)}
//               className="text-xs text-[#9CA3AF] hover:text-[#F9FAFB]"
//             >
//               Dismiss
//             </button>
//           </div>
//         )}

//         <section className="flex flex-col gap-1">
//           <h1 className="text-2xl font-semibold tracking-tight text-[#F9FAFB]">
//             Welcome back, {user.full_name.split(" ")[0]}
//           </h1>
//           <p className="text-sm text-[#9CA3AF]">
//             Signaling:{" "}
//             <span className={rt.connected ? "text-[#6FFBBE]" : "text-[#9CA3AF]"}>
//               {rt.connected ? "Connected" : "Connecting..."}
//             </span>{" "}
//             · {rt.onlineUsers.size} online
//           </p>
//         </section>

//         <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
//           <PeopleSearchList
//             query={searchQuery}
//             results={searchResults}
//             searching={searching}
//             onlineUsers={rt.onlineUsers}
//             unreadCounts={chat.unreadCounts}
//             onStartCall={rt.startCall}
//             onOpenChat={chat.openChat}
//           />
//           <RecentActivityCard
//             items={history.items}
//             loadingMore={history.loadingMore}
//             scrollRef={history.scrollRef}
//             sentinelRef={history.sentinelRef}
//             unreadCounts={chat.unreadCounts}
//             onCallBack={rt.startCall}
//             onOpenChat={chat.openChat}
//           />
//         </div>
//       </div>

//       {rt.outgoingCall && !rt.webrtc.inCall && (
//         <CallPromptModal
//           mode="outgoing"
//           name={rt.outgoingCall.targetName}
//           callType={rt.outgoingCall.callType}
//           onCancel={rt.cancelOutgoingCall}
//         />
//       )}

//       {rt.incomingCall && (
//         <CallPromptModal
//           mode="incoming"
//           name={rt.incomingCall.callerName}
//           callType={rt.incomingCall.callType}
//           onAccept={rt.acceptCall}
//           onReject={rt.rejectCall}
//         />
//       )}

//       {rt.webrtc.inCall && (
//         <ActiveCallOverlay
//           localStream={rt.webrtc.localStream}
//           remoteStream={rt.webrtc.remoteStream}
//           muted={rt.webrtc.muted}
//           cameraOff={rt.webrtc.cameraOff}
//           screenSharing={rt.webrtc.screenSharing}
//           onToggleMute={rt.webrtc.toggleMute}
//           onToggleCamera={rt.webrtc.toggleCamera}
//           onToggleScreenShare={rt.webrtc.toggleScreenShare}
//           onEndCall={rt.handleEndCall}
//         />
//       )}

//       {chat.peer && (
//         <ChatDrawer
//           loadingOlder={chat.loadingOlder}
//           hasMore={chat.hasMore}
//           isPeerTyping={chat.isPeerTyping}
//           onLoadOlder={chat.loadOlder}
//           onTyping={chat.sendTyping}
//           peer={chat.peer}
//           currentUserId={user.id}
//           isOnline={rt.onlineUsers.has(chat.peer.id)}
//           messages={chat.messages}
//           loading={chat.loading}
//           onSend={chat.sendMessage}
//           onClose={chat.closeChat}
//         />
//       )}
//     </AppShell>
//   );
// }








"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActiveCallOverlay } from "@/components/ActiveCallOverlay";
import { AppShell } from "@/components/AppShell";
import { CallPromptModal } from "@/components/CallPromptModal";
import { ChatDrawer } from "@/components/ChatDrawer";
import { PeopleSearchList } from "@/components/PeopleSearchList";
import { RecentActivityCard } from "@/components/RecentActivityCard";
import { useCallHistory } from "@/hooks/useCallHistory";
import { useChat } from "@/hooks/useChat";
import { useDashboardRealtime } from "@/hooks/useDashboardRealtime";
import { ChatMessage, User, userApi } from "@/lib/api";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searching, setSearching] = useState(false);

  const history = useCallHistory();

  const chatHandlerRef = useRef<(msg: ChatMessage) => void>(() => {});
  const chatReadRef = useRef<(fromUserId: string) => void>(() => {});
  const chatTypingRef = useRef<(fromUserId: string, typing: boolean) => void>(
    () => {}
  );

  const refreshHistory = useCallback(() => history.load(false), [history.load]);
  const onChatMessage = useCallback(
    (msg: ChatMessage) => chatHandlerRef.current(msg),
    []
  );
  const onChatRead = useCallback(
    (fromUserId: string) => chatReadRef.current(fromUserId),
    []
  );
  const onChatTyping = useCallback(
    (fromUserId: string, typing: boolean) =>
      chatTypingRef.current(fromUserId, typing),
    []
  );

  const rt = useDashboardRealtime(
    user,
    refreshHistory,
    onChatMessage,
    onChatRead,
    onChatTyping
  );
  const chat = useChat(user?.id, rt.sendSignal);

  useEffect(() => {
    chatHandlerRef.current = chat.handleIncomingMessage;
    chatReadRef.current = chat.handleReadReceipt;
    chatTypingRef.current = chat.handleTyping;
  }, [chat.handleIncomingMessage, chat.handleReadReceipt, chat.handleTyping]);

  useEffect(() => {
    userApi
      .me()
      .then((me) => {
        setUser(me);
        refreshHistory();
        chat.loadUnreadCounts();
      })
      .catch(() => router.replace("/login"))
      .finally(() => setLoading(false));
  }, [router, refreshHistory, chat.loadUnreadCounts]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        setSearchResults(await userApi.search(q));
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-[#0B0F19] flex items-center justify-center text-sm text-[#9CA3AF]">
        Loading ConnectX...
      </div>
    );
  }

  return (
    <AppShell
      user={user}
      topBarContent={
        <div className="relative flex items-center">
          <span className="material-symbols-outlined text-[18px] text-[#9CA3AF] absolute left-3 pointer-events-none">
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search users by username or email..."
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-[#F9FAFB] placeholder-[#9CA3AF] text-sm focus:border-[#6366F1] focus:ring-1 focus:ring-[#6366F1] focus:outline-none"
          />
        </div>
      }
    >
      <div className="flex flex-col gap-6">
        {rt.callNotice && (
          <div className="rounded-lg bg-[#4F46E5]/15 border border-[#6366F1]/40 px-4 py-2.5 flex items-center justify-between text-sm text-[#F9FAFB]">
            <span>{rt.callNotice}</span>
            <button
              type="button"
              onClick={() => rt.setCallNotice(null)}
              className="text-xs text-[#9CA3AF] hover:text-[#F9FAFB]"
            >
              Dismiss
            </button>
          </div>
        )}

        <section className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[#F9FAFB]">
            Welcome back, {user.full_name.split(" ")[0]}
          </h1>
          <p className="text-sm text-[#9CA3AF]">
            Signaling:{" "}
            <span className={rt.connected ? "text-[#6FFBBE]" : "text-[#9CA3AF]"}>
              {rt.connected ? "Connected" : "Connecting..."}
            </span>{" "}
            · {rt.onlineUsers.size} online
          </p>
        </section>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          <PeopleSearchList
            query={searchQuery}
            results={searchResults}
            searching={searching}
            onlineUsers={rt.onlineUsers}
            unreadCounts={chat.unreadCounts}
            onStartCall={rt.startCall}
            onOpenChat={chat.openChat}
          />
          <RecentActivityCard
            items={history.items}
            loadingMore={history.loadingMore}
            scrollRef={history.scrollRef}
            sentinelRef={history.sentinelRef}
            unreadCounts={chat.unreadCounts}
            onCallBack={rt.startCall}
            onOpenChat={chat.openChat}
          />
        </div>
      </div>

      {rt.outgoingCall && !rt.webrtc.inCall && (
        <CallPromptModal
          mode="outgoing"
          name={rt.outgoingCall.targetName}
          callType={rt.outgoingCall.callType}
          onCancel={rt.cancelOutgoingCall}
        />
      )}

      {rt.incomingCall && (
        <CallPromptModal
          mode="incoming"
          name={rt.incomingCall.callerName}
          callType={rt.incomingCall.callType}
          onAccept={rt.acceptCall}
          onReject={rt.rejectCall}
        />
      )}

      {rt.webrtc.inCall && (
        <ActiveCallOverlay
          localStream={rt.webrtc.localStream}
          remoteStream={rt.webrtc.remoteStream}
          muted={rt.webrtc.muted}
          cameraOff={rt.webrtc.cameraOff}
          screenSharing={rt.webrtc.screenSharing}
          onToggleMute={rt.webrtc.toggleMute}
          onToggleCamera={rt.webrtc.toggleCamera}
          onToggleScreenShare={rt.webrtc.toggleScreenShare}
          onEndCall={rt.handleEndCall}
        />
      )}

      {chat.peer && (
        <ChatDrawer
          peer={chat.peer}
          currentUserId={user.id}
          isOnline={rt.onlineUsers.has(chat.peer.id)}
          messages={chat.messages}
          loading={chat.loading}
          loadingOlder={chat.loadingOlder}
          hasMore={chat.hasMore}
          isPeerTyping={chat.isPeerTyping}
          onLoadOlder={chat.loadOlder}
          onSend={chat.sendMessage}
          onTyping={chat.sendTyping}
          onClose={chat.closeChat}
        />
      )}
    </AppShell>
  );
}