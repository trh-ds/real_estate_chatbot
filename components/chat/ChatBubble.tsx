import { CheckCheck } from "lucide-react";

export type ChatRole = "user" | "assistant";

export default function ChatBubble({
  role,
  content,
  time,
}: {
  role: ChatRole;
  content: string;
  time: string;
}) {
  const isUser = role === "user";
  return (
    <div className={`flex px-1.5 ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`relative max-w-[80%] rounded-2xl px-3 py-2 text-sm leading-relaxed shadow-sm ${
          isUser
            ? "bg-wa-bubble-out text-zinc-900 rounded-br-md"
            : "bg-wa-bubble-in text-zinc-900 rounded-bl-md"
        }`}
      >
        <div className="whitespace-pre-wrap break-words pr-12">{content}</div>
        <div className="absolute bottom-1 right-2 flex items-center gap-1 text-[10px] leading-none text-zinc-500">
          <span>{time}</span>
          {isUser ? (
            <CheckCheck className="size-3 text-sky-500" />
          ) : (
            <CheckCheck className="size-3 text-sky-500" />
          )}
        </div>
      </div>
    </div>
  );
}