export default function Hero({
  agencyName,
  greetingHook,
}: {
  agencyName?: string;
  greetingHook?: string;
}) {
  return (
    <section className="mx-auto w-full max-w-3xl px-5 py-10 text-center sm:py-16">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-wa-green/10 px-3 py-1 text-xs font-medium text-wa-green">
        <span className="size-1.5 rounded-full bg-wa-teal" />
        AI WhatsApp Agent for Dubai Real Estate
      </span>
      <h1 className="mt-5 text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl md:text-5xl">
        {agencyName ? (
          <>
            {agencyName}, this is what your WhatsApp could sound like.
          </>
        ) : (
          <>
            Someone in Dubai is messaging four other agents about a listing just
            like yours — right now.
          </>
        )}
      </h1>
      <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
        The first one to reply gets the viewing, even if your unit is the better
        deal. This is what your WhatsApp could sound like instead: instant, every
        time, in English or Arabic, day or night. Try it below — it already
        knows your listings.
        {greetingHook ? (
          <span className="mt-2 block font-medium text-foreground">
            {greetingHook}
          </span>
        ) : null}
      </p>
    </section>
  );
}