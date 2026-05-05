import React, { useState } from "react";
import { Send, Lock } from "lucide-react";

export default function MessageInput({ onSendMessage, disabled }) {
  const [text, setText] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim() || disabled) return;

    try {
      await onSendMessage(text);
      setText("");
    } catch (err) {
      console.error("Failed to send", err);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-4 bg-zinc-950 border-t border-zinc-800/50"
    >
      <div className="relative flex items-center">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={disabled}
          placeholder={
            disabled
              ? "Fetching recipient public key..."
              : "Type an encrypted message..."
          }
          className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 pl-4 pr-12 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={disabled || !text.trim()}
          className="absolute right-2 p-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-all disabled:opacity-50 disabled:hover:bg-emerald-600"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
      <div className="flex items-center justify-center mt-2 text-[10px] text-zinc-500 font-medium">
        <Lock className="w-3 h-3 mr-1" />
        Secured by AES-GCM & RSA-OAEP
      </div>
    </form>
  );
}
