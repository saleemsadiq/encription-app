import React, { useState, useEffect } from "react";
import { useAuth } from "../../hooks/useAuth";
import { useSocket } from "../../hooks/useSocket";
import { searchUsers } from "../../services/messages";
import { LogOut, Search, ShieldCheck, Loader2 } from "lucide-react";

export default function Sidebar({ onSelectUser, selectedUserId }) {
  const { user, logout } = useAuth();
  const { isConnected } = useSocket();

  // New State variables for the search feature
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // The Debounced Search Effect
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (query.trim().length > 0) {
        setIsSearching(true);
        try {
          const users = await searchUsers(query);
          // Filter out ourselves from the search results
          const filteredUsers = users.filter((u) => u.id !== user.id);
          setResults(filteredUsers);
        } catch (error) {
          console.error("Search failed", error);
        } finally {
          setIsSearching(false);
        }
      } else {
        setResults([]);
      }
    }, 500); // Wait 500ms after the user stops typing

    return () => clearTimeout(delayDebounceFn);
  }, [query, user.id]);

  return (
    <div className="w-80 h-full border-r border-zinc-800 bg-zinc-900/40 flex flex-col z-10 backdrop-blur-sm">
      {/* User Profile & Status Header */}
      <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/80">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-zinc-950 flex items-center justify-center border border-zinc-800 shadow-inner">
            <span className="text-emerald-500 font-bold">
              {user?.username?.[0]?.toUpperCase() || "U"}
            </span>
          </div>
          <div>
            <h3 className="text-sm font-bold text-zinc-100">
              {user?.username}
            </h3>
            <div className="flex items-center text-[10px] uppercase tracking-wider font-semibold mt-0.5">
              <span
                className={`w-1.5 h-1.5 rounded-full mr-1.5 animate-pulse ${
                  isConnected
                    ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"
                    : "bg-red-500"
                }`}
              ></span>
              <span
                className={isConnected ? "text-emerald-500" : "text-red-500"}
              >
                {isConnected ? "Secure Link Active" : "Disconnected"}
              </span>
            </div>
          </div>
        </div>
        <button
          onClick={logout}
          className="p-2 text-zinc-500 hover:text-red-400 hover:bg-zinc-800/50 rounded-lg transition-all"
          title="Disconnect & Wipe Memory"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>

      {/* search Bar */}
      <div className="p-4 border-b border-zinc-800/50">
        <div className="relative group">
          <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-zinc-500 group-focus-within:text-emerald-500 transition-colors" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search network..."
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 pl-9 pr-4 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/50 transition-all shadow-inner"
          />
          {isSearching && (
            <Loader2 className="w-4 h-4 absolute right-3 top-1/2 transform -translate-y-1/2 text-emerald-500 animate-spin" />
          )}
        </div>
      </div>

      {/* results List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1 custom-scrollbar">
        <div className="px-1 py-2 text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">
          {query.length > 0 ? "Search Results" : "Network Directory"}
        </div>

        {results.map((foundUser) => (
          <button
            key={foundUser.id}
            onClick={() => onSelectUser(foundUser.id)}
            className={`w-full flex items-center p-3 rounded-xl transition-all duration-200 ${
              selectedUserId === foundUser.id
                ? "bg-zinc-800/80 border-l-2 border-emerald-500 shadow-md"
                : "hover:bg-zinc-800/40 border-l-2 border-transparent"
            }`}
          >
            <div className="w-10 h-10 rounded-full bg-zinc-950 flex items-center justify-center border border-zinc-800 mr-3 relative">
              <span className="text-zinc-300 font-medium text-sm">
                {foundUser.username.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="flex-1 text-left">
              <div className="flex items-center justify-between mb-0.5">
                <span
                  className={`text-sm font-semibold ${
                    selectedUserId === foundUser.id
                      ? "text-emerald-400"
                      : "text-zinc-200"
                  }`}
                >
                  {foundUser.username}
                </span>
              </div>
              <div className="flex items-center text-[11px] text-zinc-500">
                <ShieldCheck className="w-3 h-3 text-emerald-500 mr-1.5 opacity-80" />
                <span className="truncate">{foundUser.display_name}</span>
              </div>
            </div>
          </button>
        ))}

        {query.length > 0 && results.length === 0 && !isSearching && (
          <div className="text-center text-zinc-500 text-xs py-4">
            No authorized users found.
          </div>
        )}
      </div>
    </div>
  );
}
