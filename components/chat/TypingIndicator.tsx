export default function TypingIndicator() {
  return (
    <div className="flex items-end gap-1 px-1">
      <div className="flex items-center gap-1 rounded-[18px] rounded-bl-[5px] bg-white px-3 py-2.5 shadow-sm">
        <span className="size-1.5 rounded-full bg-[#7a7a7a] animate-chat-typing" />
        <span
          className="size-1.5 rounded-full bg-[#7a7a7a] animate-chat-typing"
          style={{ animationDelay: "0.15s" }}
        />
        <span
          className="size-1.5 rounded-full bg-[#7a7a7a] animate-chat-typing"
          style={{ animationDelay: "0.3s" }}
        />
      </div>
    </div>
  );
}