import { Building2 } from "lucide-react";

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

export default function ListingCard({ listing }: { listing: Listing }) {
  const period =
    listing.listing_type === "rent"
      ? listing.price_period === "monthly"
        ? "/mo"
        : "/yr"
      : "";
  return (
    <div className="overflow-hidden rounded-[18px] border border-[#e0e0e0] bg-white product-shadow">
      <div className="flex h-20 items-center justify-center bg-[#f5f5f7]">
        <Building2 className="size-8 text-[#0066cc]" />
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#1d1d1f]">
              {listing.building_name}
            </p>
            <p className="truncate text-xs text-[#6e6e73]">
              {listing.community}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-[#f5f5f7] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#1d1d1f]">
            {listing.status === "ready" ? "Ready" : "Off-plan"}
          </span>
        </div>
        <p className="mt-2 text-sm font-semibold text-[#1d1d1f]">
          AED {listing.price_aed.toLocaleString("en-AE")}
          <span className="text-xs font-normal text-[#6e6e73]">{period}</span>
        </p>
        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#6e6e73]">
          <span>{listing.bedrooms} bed</span>
          <span>· {listing.bathrooms} bath</span>
          <span>· {listing.size_sqft.toLocaleString("en-AE")} sqft</span>
          <span>· {listing.listing_type}</span>
        </div>
      </div>
    </div>
  );
}