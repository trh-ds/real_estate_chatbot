import Link from "next/link";
import { notFound } from "next/navigation";

import ChatWidget from "@/components/chat/ChatWidget";
import DemoDisclaimerBanner from "@/components/chat/DemoDisclaimerBanner";
import Hero from "@/components/landing/Hero";
import ReplySpeedComparator from "@/components/landing/ReplySpeedComparator";
import NavBar, { SubNav } from "@/components/landing/NavBar";
import Footer from "@/components/landing/Footer";
import agenciesData from "@/data/agencies.json";
import listingsData from "@/data/dummy_listings.json";

interface AgencyConfig {
  slug: string;
  agencyName: string;
  contactName?: string;
  greetingHook?: string;
  listingIds: string[];
}

interface Listing {
  id: string;
  community: string;
  building_name: string;
  bedrooms: number;
  bathrooms: number;
  size_sqft: number;
  listing_type: "sale" | "rent";
  price_aed: number;
  price_period: "yearly" | "monthly" | null;
  status: "ready" | "off-plan";
}

export default async function DemoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const agencies = agenciesData as AgencyConfig[];
  const cfg = agencies.find((a) => a.slug === slug);
  if (!cfg) notFound();

  const allListings = listingsData as Listing[];
  const agencyListings = allListings.filter((l) => cfg.listingIds.includes(l.id));

  return (
    <div className="flex min-h-full flex-col">
      <NavBar />
      <SubNav
        label={cfg.agencyName}
        cta={{ label: "Try the chat", href: "#chat" }}
      />
      <main className="flex-1">
        <Hero agencyName={cfg.agencyName} greetingHook={cfg.greetingHook} />

        {/* Dark product tile: the chat widget */}
        <section id="chat" className="bg-[#272729] px-5 py-20 text-center md:py-28">
          <div className="mx-auto max-w-4xl">
            <h2 className="text-display-lg text-white">
              Try it now. It already knows {cfg.agencyName}’s listings.
            </h2>
            <p className="mt-4 text-lead text-[#cccccc]">
              Ask about a community, budget, or timeline — the AI replies in
              seconds and captures every qualifying detail.
            </p>
            <div className="mt-12 flex justify-center">
              <ChatWidget agency={cfg} listings={agencyListings} />
            </div>
            <div className="mt-10">
              <DemoDisclaimerBanner />
            </div>
          </div>
        </section>

        <ReplySpeedComparator />

        {/* CTA tile */}
        <section className="bg-white px-5 py-20 text-center md:py-28">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-display-lg text-[#1d1d1f]">
              See every lead in your dashboard.
            </h2>
            <p className="mt-4 text-lead text-[#6e6e73]">
              Qualified leads, viewings, and full transcripts update in
              real-time — so you only spend time on buyers who are ready.
            </p>
            <div className="mt-8 flex justify-center gap-4">
              <Link href="/login" className="btn-pill-primary">
                Open dashboard
              </Link>
              <Link href="/" className="btn-pill-secondary">
                Back to overview
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}