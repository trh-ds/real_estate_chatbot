import { ShieldAlert } from "lucide-react";

export default function DemoDisclaimerBanner() {
  return (
    <div className="mx-auto w-full max-w-3xl px-5">
      <div className="flex items-start gap-2.5 rounded-[18px] border border-[#e0e0e0] bg-white px-4 py-3 text-body-apple text-[#6e6e73]">
        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-[#0066cc]" />
        <p>
          <span className="font-semibold text-[#1d1d1f]">Demo data for illustration purposes</span>{" "}
          — listings are synthetic (real pricing bands, invented building names).
        </p>
      </div>
    </div>
  );
}