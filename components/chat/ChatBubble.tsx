import { CheckCheck } from "lucide-react";

export type ChatRole = "user" | "assistant";

// ponytail: tiny inline-markdown renderer — **bold**, *italic*, `code` only.
function renderInline(text: string, keyBase: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let rest = text;
  let key = 0;
  const push = (node: React.ReactNode) => nodes.push(node);
  while (rest.length > 0) {
    const m = rest.match(/(\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/);
    if (!m || m.index === undefined) {
      push(rest);
      break;
    }
    if (m.index > 0) push(rest.slice(0, m.index));
    const [full, , bold, ital, code] = m;
    if (bold) {
      push(<strong key={`${keyBase}-${key++}`} className="font-semibold">{bold}</strong>);
    } else if (ital) {
      push(<em key={`${keyBase}-${key++}`} className="italic">{ital}</em>);
    } else if (code) {
      push(
        <code key={`${keyBase}-${key++}`} className="rounded bg-black/10 px-1 py-0.5 font-mono text-[0.85em]">
          {code}
        </code>,
      );
    }
    rest = rest.slice(full.length);
  }
  return nodes;
}

function FormattedText({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: React.ReactNode[] = [];
  let bulletBuf: string[] = [];
  let key = 0;
  const flushBullets = () => {
    if (bulletBuf.length > 0) {
      blocks.push(
        <ul key={`ul-${key++}`} className="my-1 list-disc space-y-0.5 pl-4">
          {bulletBuf.map((b, i) => (
            <li key={`li-${key}-${i}`}>{renderInline(b, `b${key}-${i}`)}</li>
          ))}
        </ul>,
      );
      bulletBuf = [];
    }
  };
  for (const line of lines) {
    const bm = line.match(/^\s*[-*]\s+(.*)/);
    if (bm) {
      bulletBuf.push(bm[1]);
    } else {
      flushBullets();
      blocks.push(
        <p key={`p-${key++}`} className={bulletBuf.length || blocks.length ? "mt-1" : ""}>
          {renderInline(line, `p${key}`) || "\u00A0"}
        </p>,
      );
    }
  }
  flushBullets();
  return <div className="space-y-0.5">{blocks}</div>;
}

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
        <div className="break-words pr-12">
          <FormattedText text={content} />
        </div>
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