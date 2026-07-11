import { ShieldAlert } from "lucide-react";

export default function DemoDisclaimerBanner() {
  return (
    <div className="mx-auto w-full max-w-3xl px-5">
      <div className="flex items-start gap-2.5 rounded-lg border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
        <p>
          <span className="font-semibold">Demo data for illustration purposes</span>{" "}
          — listings are synthetic (real pricing bands, invented building names).
        </p>
      </div>
    </div>
  );
}