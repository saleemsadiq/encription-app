// MessageList.jsx
import MessageBubble from "./MessageBubble";
import { useAuth } from "../../hooks/useAuth";

export default function MessageList({ messages }) {
  const { user } = useAuth();

  return (
    <div className="flex flex-col-reverse px-4 py-4 gap-1 overflow-y-auto flex-1">
      {messages.map((msg) => (
        <MessageBubble
          key={msg.id}
          message={msg}
          isOwn={msg.from_user_id === user?.id}
        />
      ))}
    </div>
  );
}
