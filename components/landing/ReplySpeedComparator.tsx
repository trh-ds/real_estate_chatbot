export default function ReplySpeedComparator() {
  return (
    <section
      id="how-it-works"
      className="bg-[#f5f5f7] px-5 py-20 text-center md:py-28"
    >
      <div className="mx-auto max-w-4xl">
        <h2 className="text-display-lg text-[#1d1d1f]">Replies in seconds, not hours.</h2>
        <p className="mt-4 text-lead text-[#6e6e73]">
          The average Dubai broker takes ~4 hours to respond. By then, the
          buyer has already booked viewings with whoever answered first.
        </p>

        <div className="mt-12 grid gap-8 sm:grid-cols-2">
          <MetricCard
            value="~4 hours"
            label="Typical broker reply"
            sub="Lead already moved on"
          />
          <MetricCard
            value="~4 seconds"
            label="Nxtvision AI reply"
            sub="Qualified and routed to your calendar"
            highlight
          />
        </div>
      </div>
    </section>
  );
}

function MetricCard({
  value,
  label,
  sub,
  highlight,
}: {
  value: string;
  label: string;
  sub: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-[18px] border px-6 py-10 text-center ${
        highlight
          ? "border-transparent bg-white product-shadow"
          : "border-[#e0e0e0] bg-white"
      }`}
    >
      <p
        className={`text-display-md ${
          highlight ? "text-[#0066cc]" : "text-[#7a7a7a]"
        }`}
      >
        {value}
      </p>
      <p className="mt-2 text-tagline text-[#1d1d1f]">{label}</p>
      <p className="mt-1 text-body-apple text-[#6e6e73]">{sub}</p>
    </div>
  );
}