import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { Flame, Thermometer, Snowflake } from "lucide-react";

type Urgency = "cold" | "warm" | "hot";

const styles: Record<Urgency, { label: string; cls: string; Icon: typeof Flame }> = {
  hot: {
    label: "Hot lead",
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
    cls: "bg-zinc-100 text-zinc-700 border-zinc-300",
    Icon: Snowflake,
  },
};

export default function HotLeadBadge({ urgency }: { urgency: Urgency }) {
  const s = styles[urgency] ?? styles.cold;
  const Icon = s.Icon;
  return (
    <Badge variant="outline" className={cn("gap-1 border", s.cls)}>
      <Icon className="size-3" />
      {s.label}
    </Badge>
  );
}