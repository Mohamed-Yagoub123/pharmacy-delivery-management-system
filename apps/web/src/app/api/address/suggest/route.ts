import { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/api";
import { formatPostalInput } from "@/lib/inputFormat";

type NominatimItem = {
  display_name: string;
  address?: {
    house_number?: string;
    road?: string;
    pedestrian?: string;
    neighbourhood?: string;
    suburb?: string;
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    state?: string;
    state_code?: string;
    postcode?: string;
    country_code?: string;
  };
};

const PROVINCE_NAME_TO_CODE: Record<string, string> = {
  alberta: "AB",
  "british columbia": "BC",
  manitoba: "MB",
  "new brunswick": "NB",
  newfoundland: "NL",
  "newfoundland and labrador": "NL",
  "nova scotia": "NS",
  "northwest territories": "NT",
  nunavut: "NU",
  ontario: "ON",
  "prince edward island": "PE",
  quebec: "QC",
  québec: "QC",
  saskatchewan: "SK",
  yukon: "YT",
};

function toProvinceCode(state?: string, stateCode?: string) {
  if (stateCode && /^[A-Z]{2}$/i.test(stateCode)) return stateCode.toUpperCase();
  if (!state) return "";
  return PROVINCE_NAME_TO_CODE[state.toLowerCase()] || "";
}

function extractHouseNumber(q: string) {
  const match = q.trim().match(/^(\d+[A-Za-z]?)\b/);
  return match?.[1] || "";
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  if (q.length < 3) return jsonOk({ suggestions: [] });

  try {
    const houseFromQuery = extractHouseNumber(q);

    // Prefer structured street search when we have a house number + context
    const freeUrl = new URL("https://nominatim.openstreetmap.org/search");
    freeUrl.searchParams.set("format", "json");
    freeUrl.searchParams.set("addressdetails", "1");
    freeUrl.searchParams.set("countrycodes", "ca");
    freeUrl.searchParams.set("limit", "8");
    freeUrl.searchParams.set("dedupe", "1");
    freeUrl.searchParams.set("q", q);

    const structuredUrl = new URL("https://nominatim.openstreetmap.org/search");
    structuredUrl.searchParams.set("format", "json");
    structuredUrl.searchParams.set("addressdetails", "1");
    structuredUrl.searchParams.set("countrycodes", "ca");
    structuredUrl.searchParams.set("limit", "8");
    structuredUrl.searchParams.set("dedupe", "1");
    const parts = q.split(",").map((p) => p.trim()).filter(Boolean);
    const streetPart = parts[0] || q;
    const cityPart = parts[1] || "";
    const provincePart = parts[2] || "";

    structuredUrl.searchParams.set("street", streetPart);
    if (cityPart && !/^[A-Z]{2}$/i.test(cityPart) && cityPart.toLowerCase() !== "canada") {
      structuredUrl.searchParams.set("city", cityPart);
    }
    if (provincePart && provincePart.toLowerCase() !== "canada") {
      structuredUrl.searchParams.set("state", provincePart);
    }
    structuredUrl.searchParams.set("country", "Canada");

    const headers = {
      "User-Agent": "PDMS-PharmacyDelivery/1.0 (local-dev)",
      Accept: "application/json",
    };

    const [freeRes, structuredRes] = await Promise.all([
      fetch(freeUrl.toString(), { headers, next: { revalidate: 0 } }),
      houseFromQuery
        ? fetch(structuredUrl.toString(), { headers, next: { revalidate: 0 } })
        : Promise.resolve(null),
    ]);

    if (!freeRes.ok) {
      return jsonError("Address lookup unavailable", 502);
    }

    const freeItems = (await freeRes.json()) as NominatimItem[];
    const structuredItems =
      structuredRes && structuredRes.ok
        ? ((await structuredRes.json()) as NominatimItem[])
        : [];

    const items = [...structuredItems, ...freeItems];
    const seen = new Set<string>();

    const mapped = items
      .map((item, index) => {
        const a = item.address || {};
        const house = a.house_number || "";
        const road = a.road || a.pedestrian || "";
        const street = [house, road].filter(Boolean).join(" ");
        const city =
          a.city || a.town || a.village || a.municipality || a.suburb || "";
        const state = toProvinceCode(a.state, a.state_code);
        const rawPostal = (a.postcode || "").toUpperCase();
        // Street-only OSM results often carry a nearby/area postal — unreliable.
        // Only autofill postal when this result is house-level (or matches typed house #).
        const precise =
          Boolean(house) &&
          (!houseFromQuery ||
            house.toLowerCase() === houseFromQuery.toLowerCase());
        const postalCode = precise ? formatPostalInput(rawPostal) : "";

        return {
          id: `${index}-${street}-${city}-${rawPostal}-${house}`,
          label: item.display_name,
          addressLine1: street || item.display_name.split(",")[0] || "",
          city,
          state,
          postalCode,
          houseNumber: house,
          precise,
        };
      })
      .filter((s) => {
        const key = `${s.addressLine1}|${s.city}|${s.postalCode}|${s.houseNumber}`;
        if (seen.has(key) || seen.has(s.label)) return false;
        seen.add(key);
        seen.add(s.label);
        return Boolean(s.addressLine1);
      })
      // Prefer precise house matches first
      .sort((a, b) => Number(b.precise) - Number(a.precise))
      .slice(0, 6)
      .map(({ houseNumber: _h, precise: _p, ...rest }) => rest);

    return jsonOk({ suggestions: mapped });
  } catch {
    return jsonError("Address lookup failed", 502);
  }
}
