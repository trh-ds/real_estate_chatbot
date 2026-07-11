import { notFound } from "next/navigation";

import ChatWidget from "@/components/chat/ChatWidget";
import DemoDisclaimerBanner from "@/components/chat/DemoDisclaimerBanner";
import Hero from "@/components/landing/Hero";
import ReplySpeedComparator from "@/components/landing/ReplySpeedComparator";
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
  const agencyListings = allListings.filter((l) =>
    cfg.listingIds.includes(l.id)
  );

  return (
    <main className="flex flex-1 flex-col gap-8 pb-16">
      <Hero agencyName={cfg.agencyName} greetingHook={cfg.greetingHook} />
      <DemoDisclaimerBanner />
      <ReplySpeedComparator />
      <div className="mx-auto w-full">
        <ChatWidget agency={cfg} listings={agencyListings} />
      </div>
      <p className="text-center text-xs text-muted-foreground">
        Powered by{" "}
        <span className="font-semibold text-foreground">Nxtvision</span>
      </p>
    </main>
  );
}