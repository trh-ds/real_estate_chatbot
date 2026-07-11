import { Flame, Thermometer, Snowflake } from "lucide-react";

type Urgency = "cold" | "warm" | "hot";

const styles: Record<Urgency, { label: string; cls: string; Icon: typeof Flame }> = {
  hot: {
    label: "Hot",
    cls: "bg-red-100 text-red-800 border-red-300",
    Icon: Flame,
  },
  warm: {
    label: "Warm",
    cls: "bg-amber-100 text-amber-800 border-amber-300",
    Icon: Thermometer,
  },
  cold: {
    label: "Cold",
    cls: "bg-[#f5f5f7] text-[#6e6e73] border-[#e0e0e0]",
    Icon: Snowflake,
  },
};

export default function HotLeadBadge({ urgency }: { urgency: Urgency }) {
  const s = styles[urgency] ?? styles.cold;
  const Icon = s.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${s.cls}`}
    >
      <Icon className="size-3" />
      {s.label}
    </span>
  );
}