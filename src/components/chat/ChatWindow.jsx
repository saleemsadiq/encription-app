// src/components/chat/ChatWindow.jsx
import React, { useEffect, useRef } from "react";
import { useConversation } from "../../hooks/useConversation";
import MessageInput from "./MessageInput";
import { ShieldCheck, ShieldAlert, Loader2 } from "lucide-react";

export default function ChatWindow({ selectedUser }) {
  const { messages, loading, error, sendMessage, recipientPubKey } =
    useConversation(selectedUser.id);
  const messagesEndRef = useRef(null);
  const scrollContainerRef = useRef(null);

  // ✅ Fix: scroll the container directly instead of fighting flex-col-reverse
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop =
        scrollContainerRef.current.scrollHeight;
    }
  }, [messages]);

  if (loading && messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center bg-zinc-950">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  // ✅ Fix: display oldest-first so scroll-to-bottom makes sense
  const displayMessages = [...messages].reverse();

  return (
    <div className="flex-1 flex flex-col bg-zinc-950/50 h-full">
      {/* Header */}
      <div className="p-4 border-b border-zinc-800/50 bg-zinc-900/80 backdrop-blur-sm flex items-center">
        <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center mr-3 border border-zinc-700">
          <span className="text-zinc-300 font-bold">
            {selectedUser.username.charAt(0).toUpperCase()}
          </span>
        </div>
        <div>
          <h2 className="font-bold text-zinc-100">{selectedUser.username}</h2>
          <div className="flex items-center text-[10px] text-emerald-500 font-mono mt-0.5">
            <ShieldCheck className="w-3 h-3 mr-1" />
            E2EE Verified
          </div>
        </div>
      </div>

      {/* ✅ Fix: normal flex-col, scroll container ref, messages oldest→newest */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 flex flex-col"
      >
        {displayMessages.map((msg) => {
          const isMine = msg.from_user_id !== selectedUser.id;
          return (
            <div
              key={msg.id}
              className={`flex ${isMine ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                  msg.decryptionError
                    ? "bg-red-950/50 border border-red-900 text-red-400"
                    : isMine
                    ? "bg-emerald-600 text-white rounded-br-none shadow-[0_4px_15px_rgba(16,185,129,0.2)]"
                    : "bg-zinc-800 border border-zinc-700 text-zinc-100 rounded-bl-none shadow-md"
                }`}
              >
                <p className="text-sm">{msg.plaintext}</p>
                <div
                  className={`text-[10px] mt-1 flex items-center ${
                    isMine
                      ? "justify-end text-emerald-200"
                      : "justify-start text-zinc-500"
                  }`}
                >
                  {msg.decryptionError && (
                    <ShieldAlert className="w-3 h-3 mr-1" />
                  )}
                  {new Date(msg.created_at).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {error && (
        <div className="bg-red-950/50 border-t border-red-900 text-red-400 text-xs p-2 text-center">
          {error}
        </div>
      )}

      <MessageInput onSendMessage={sendMessage} disabled={!recipientPubKey} />
    </div>
  );
}
