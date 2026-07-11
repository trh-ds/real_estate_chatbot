import { NextResponse } from "next/server";
import agencies from "@/data/agencies.json";

interface AgencyConfig {
  slug: string;
  agencyName: string;
  contactName?: string;
  greetingHook?: string;
  listingIds: string[];
}

const list = agencies as AgencyConfig[];

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await params;
  const agency = list.find((a) => a.slug === slug);
  if (!agency) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(agency);
}