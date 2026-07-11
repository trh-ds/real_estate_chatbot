import { MessageCircle } from "lucide-react";

export default function Hero({
  agencyName,
  greetingHook,
}: {
  agencyName?: string;
  greetingHook?: string;
}) {
  return (
    <section className="flex flex-col items-center bg-white px-5 pb-20 pt-16 text-center md:pt-24">
      <span className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-[#e0e0e0] bg-[#fafafc] px-3 py-1.5 text-caption-apple text-[#1d1d1f]">
        <MessageCircle className="size-3.5 text-[#0066cc]" />
        AI WhatsApp Agent for Dubai Real Estate
      </span>

      <h1 className="max-w-4xl text-hero-display text-[#1d1d1f]">
        {agencyName ? (
          <>
            {agencyName}, this is what your
            <br className="hidden sm:block" /> WhatsApp could sound like.
          </>
        ) : (
          <>
            Your next lead is messaging
            <br className="hidden sm:block" /> four other agents right now.
          </>
        )}
      </h1>

      <p className="mt-6 max-w-2xl text-lead text-[#6e6e73]">
        Whoever replies first gets the viewing. Nxtvision answers in seconds —
        in English or Arabic, day or night — so your listings stop losing to
        slower brokers.
      </p>

      {greetingHook ? (
        <p className="mt-3 max-w-2xl text-body-apple font-medium text-[#1d1d1f]">
          {greetingHook}
        </p>
      ) : null}

      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <a href="#chat" className="btn-pill-primary">
          Try the demo
        </a>
        <a href="#how-it-works" className="btn-pill-secondary">
          See how it works
        </a>
      </div>
    </section>
  );
}