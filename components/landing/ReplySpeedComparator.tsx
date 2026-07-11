export default function ReplySpeedComparator() {
  const brokerPct = 100;
  const aiPct = (4 / (4 * 3600)) * 100;
  return (
    <section className="mx-auto w-full max-w-xl px-5 py-8">
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <h2 className="text-center text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Reply speed
        </h2>
        <div className="mt-5 space-y-5">
          <Bar
            label="Typical broker reply"
            value="~4 hours"
            widthPct={brokerPct}
            color="bg-zinc-400"
          />
          <Bar
            label="This AI agent"
            value="~4 seconds"
            widthPct={Math.max(aiPct, 2)}
            color="bg-wa-teal"
          />
        </div>
        <p className="mt-5 text-center text-sm text-muted-foreground">
          Stop losing leads to whoever answers first.
        </p>
      </div>
    </section>
  );
}

function Bar({
  label,
  value,
  widthPct,
  color,
}: {
  label: string;
  value: string;
  widthPct: number;
  color: string;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <span className="font-medium text-foreground">{label}</span>
        <span className="text-muted-foreground">{value}</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${widthPct}%` }}
        />
      </div>
    </div>
  );
}