import { Building } from "lucide-react";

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
    <div className="overflow-hidden rounded-xl border border-border bg-white shadow-sm">
      <div className="flex h-20 items-center justify-center bg-gradient-to-br from-sky-200 via-teal-200 to-emerald-200">
        <Building className="size-8 text-wa-green/70" />
      </div>
      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              {listing.building_name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {listing.community}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-wa-green/10 px-2 py-0.5 text-[10px] font-medium uppercase text-wa-green">
            {listing.status === "ready" ? "Ready" : "Off-plan"}
          </span>
        </div>
        <p className="mt-2 text-sm font-semibold text-foreground">
          AED {listing.price_aed.toLocaleString("en-AE")}
          <span className="text-xs font-normal text-muted-foreground">
            {period}
          </span>
        </p>
        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>{listing.bedrooms} bed</span>
          <span>· {listing.bathrooms} bath</span>
          <span>· {listing.size_sqft.toLocaleString("en-AE")} sqft</span>
          <span>· {listing.listing_type}</span>
        </div>
      </div>
    </div>
  );
}