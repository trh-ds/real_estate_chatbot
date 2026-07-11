import Link from "next/link";
import DemoDisclaimerBanner from "@/components/chat/DemoDisclaimerBanner";
import Hero from "@/components/landing/Hero";
import ReplySpeedComparator from "@/components/landing/ReplySpeedComparator";
import Footer from "@/components/landing/Footer";
import NavBar from "@/components/landing/NavBar";
import agenciesData from "@/data/agencies.json";
import { MessageSquare, BarChart3, ShieldCheck } from "lucide-react";

interface AgencyConfig {
  slug: string;
  agencyName: string;
  greetingHook?: string;
  listingIds: string[];
}

export default function Home() {
  const agencies = (agenciesData as AgencyConfig[]).slice(0, 3);

  return (
    <div className="flex min-h-full flex-col">
      <NavBar />
      <main className="flex-1">
        <Hero />

        {/* Dark product tile: the AI chat as the product */}
        <section className="bg-[#272729] px-5 py-20 text-center md:py-28">
          <div className="mx-auto max-w-4xl">
            <h2 className="text-display-lg text-white">
              It already knows your listings.
            </h2>
            <p className="mt-4 text-lead text-[#cccccc]">
              Every broker gets their own demo link. The AI is pre-loaded with
              your actual communities, buildings, and pricing — so prospects
              feel like it is already working for them.
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-4">
              {agencies.map((a) => (
                <a
                  key={a.slug}
                  href={`/demo/${a.slug}`}
                  className="btn-pill-primary"
                >
                  {a.agencyName} demo
                </a>
              ))}
            </div>
          </div>
        </section>

        <ReplySpeedComparator />

        {/* Feature grid in light utility cards */}
        <section className="bg-white px-5 py-20 md:py-28">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-center text-display-lg text-[#1d1d1f]">
              Qualify, capture, book.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-center text-body-apple text-[#6e6e73]">
              The AI asks budget, area, timeline, and buy-or-rent automatically
              — then writes the lead into your dashboard already scored as
              hot, warm, or cold.
            </p>
            <div className="mt-12 grid gap-6 sm:grid-cols-3">
              <FeatureCard
                icon={<MessageSquare className="size-7 text-[#0066cc]" />}
                title="Instant WhatsApp replies"
                body="Answers in English or Arabic, 24/7, with your agency’s listings as context."
              />
              <FeatureCard
                icon={<BarChart3 className="size-7 text-[#0066cc]" />}
                title="Qualified leads only"
                body="Joke budgets and bad-faith enquiries land in a Bin tab; real buyers hit your inbox."
              />
              <FeatureCard
                icon={<ShieldCheck className="size-7 text-[#0066cc]" />}
                title="Viewings on your calendar"
                body="Hot leads who want to view get an event created automatically — broker-ready."
              />
            </div>
          </div>
        </section>

        {/* CTA tile */}
        <section className="bg-[#f5f5f7] px-5 py-20 text-center md:py-28">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-display-lg text-[#1d1d1f]">
              Ready for your free 7-day pilot?
            </h2>
            <p className="mt-4 text-lead text-[#6e6e73]">
              This demo uses placeholder listings so you can see exactly how it
              behaves. Plug in your real inventory and it is live in days — no
              commitment.
            </p>
            <div className="mt-8 flex justify-center gap-4">
              <Link href="/demo/marina-elite-realty" className="btn-pill-primary">
                Open a sample demo
              </Link>
              <Link href="/login" className="btn-pill-secondary">
                Broker dashboard
              </Link>
            </div>
          </div>
          <div className="mt-10">
            <DemoDisclaimerBanner />
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-6">
      <div className="mb-4">{icon}</div>
      <h3 className="text-body-strong text-[#1d1d1f]">{title}</h3>
      <p className="mt-2 text-body-apple text-[#6e6e73]">{body}</p>
    </div>
  );
}