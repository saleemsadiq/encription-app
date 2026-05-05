import { formatMessageTime } from "../../utils/time";

/**
 * MessageBubble
 * Renders a single message in the chat thread.
 *
 * Props:
 *   message  — the message object from state (must have .plaintext or .decryptionError)
 *   isOwn    — true if the logged-in user sent this message
 */
export default function MessageBubble({ message, isOwn }) {
  const time = message.created_at ? formatMessageTime(message.created_at) : "";

  // ── Decryption failed ────────────────────────────────────────────────────
  if (message.decryptionError || message.plaintext === null) {
    return (
      <div className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-1`}>
        <div className="flex flex-col gap-0.5 max-w-[70%]">
          <div
            className={`
              px-4 py-2.5 rounded-2xl text-sm italic
              border border-dashed border-surface-border
              text-text-muted bg-surface-raised
              ${isOwn ? "rounded-br-sm" : "rounded-bl-sm"}
            `}
          >
            🔒 Could not decrypt this message
          </div>
          {time && (
            <span
              className={`text-[10px] text-text-muted px-1 ${
                isOwn ? "text-right" : "text-left"
              }`}
            >
              {time}
            </span>
          )}
        </div>
      </div>
    );
  }

  // ── Normal message ───────────────────────────────────────────────────────
  return (
    <div className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-1`}>
      <div className="flex flex-col gap-0.5 max-w-[70%]">
        <div
          className={`
            px-4 py-2.5 rounded-2xl text-sm leading-relaxed wrap-break-word
            ${
              isOwn
                ? "bg-accent text-white rounded-br-sm"
                : "bg-surface-overlay text-text-primary rounded-bl-sm"
            }
          `}
        >
          {message.plaintext}
        </div>
        {time && (
          <span
            className={`text-[10px] text-text-muted px-1 ${
              isOwn ? "text-right" : "text-left"
            }`}
          >
            {time}
          </span>
        )}
      </div>
    </div>
  );
}
