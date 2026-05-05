import React, { useState } from "react";
import Sidebar from "../components/sidebar/Sidebar";
import ChatWindow from "../components/chat/ChatWindow";
import { Lock } from "lucide-react";

export default function ChatPage() {
  // this state tracks who you are currently talking to
  const [selectedUserId, setSelectedUserId] = useState(null);

  return (
    <div className="h-screen w-full flex bg-zinc-950 overflow-hidden">
      {/* Left Panel */}
      <Sidebar
        onSelectUser={setSelectedUserId}
        selectedUserId={selectedUserId}
      />

      {/* Right Panel */}
      <div className="flex-1 flex flex-col relative bg-zinc-950">
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] pointer-events-none"></div>

        {selectedUserId ? (
          <ChatWindow selectedUserId={selectedUserId} />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 z-10">
            <div className="w-16 h-16 border border-zinc-800 rounded-2xl flex items-center justify-center mb-4 bg-zinc-900/50 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
              <Lock className="w-8 h-8 text-emerald-500/50" />
            </div>
            <p className="text-sm font-medium tracking-wide">
              Select a secure channel to begin
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
