import DemoDisclaimerBanner from "@/components/chat/DemoDisclaimerBanner";
import Hero from "@/components/landing/Hero";
import ReplySpeedComparator from "@/components/landing/ReplySpeedComparator";
import agenciesData from "@/data/agencies.json";

interface AgencyConfig {
  slug: string;
  agencyName: string;
  greetingHook?: string;
  listingIds: string[];
}

export default function Home() {
  const agencies = (agenciesData as AgencyConfig[]).slice(0, 3);
  return (
    <main className="flex flex-1 flex-col gap-8 pb-16">
      <Hero />
      <ReplySpeedComparator />
      <section className="mx-auto w-full max-w-2xl px-5 text-center">
        <p className="text-base text-muted-foreground">
          Open your personalized link to try it on your listings — or grab a
          sample demo below to see how it behaves.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {agencies.map((a) => (
            <a
              key={a.slug}
              href={`/demo/${a.slug}`}
              className="rounded-full border border-border bg-white px-4 py-2 text-sm font-medium text-foreground shadow-sm transition hover:border-wa-green hover:text-wa-green"
            >
              {a.agencyName} demo →
            </a>
          ))}
        </div>
      </section>
      <div className="py-2">
        <DemoDisclaimerBanner />
      </div>
      <p className="text-center text-xs text-muted-foreground">
        Powered by{" "}
        <span className="font-semibold text-foreground">Nxtvision</span>
      </p>
    </main>
  );
}