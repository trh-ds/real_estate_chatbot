export default function TypingIndicator() {
  return (
    <div className="flex items-end gap-1 px-1">
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-wa-bubble-in px-3 py-2.5">
        <span className="size-1.5 rounded-full bg-zinc-500 animate-chat-typing" />
        <span
          className="size-1.5 rounded-full bg-zinc-500 animate-chat-typing"
          style={{ animationDelay: "0.15s" }}
        />
        <span
          className="size-1.5 rounded-full bg-zinc-500 animate-chat-typing"
          style={{ animationDelay: "0.3s" }}
        />
      </div>
    </div>
  );
}