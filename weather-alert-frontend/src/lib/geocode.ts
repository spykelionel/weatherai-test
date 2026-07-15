// Free geocoding via OpenStreetMap Nominatim- no API key required.
// Usage policy: low volume only, max ~1 req/sec. We debounce searches to comply.
// Docs: https://nominatim.org/release-docs/latest/api/Search/

const NOMINATIM = "https://nominatim.openstreetmap.org";

export interface PlaceResult {
  name: string; // short, friendly label
  displayName: string; // full address string
  lat: number;
  lon: number;
}

interface NominatimPlace {
  display_name: string;
  lat: string;
  lon: string;
  name?: string;
  address?: Record<string, string>;
}

/** Prefer a concise place name (city/town/…) over the full address. */
function shortName(p: NominatimPlace): string {
  const a = p.address ?? {};
  const primary =
    p.name ||
    a.city ||
    a.town ||
    a.village ||
    a.hamlet ||
    a.suburb ||
    a.county ||
    a.state;
  const country = a.country;
  if (primary && country && primary !== country)
    return `${primary}, ${country}`;
  return primary || p.display_name.split(",")[0];
}

export async function searchPlaces(
  query: string,
  signal?: AbortSignal,
): Promise<PlaceResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = `${NOMINATIM}/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`Geocoding failed (${res.status})`);
  const data = (await res.json()) as NominatimPlace[];
  return data.map((p) => ({
    name: shortName(p),
    displayName: p.display_name,
    lat: Number(p.lat),
    lon: Number(p.lon),
  }));
}

export async function reverseGeocode(
  lat: number,
  lon: number,
  signal?: AbortSignal,
): Promise<string> {
  const url = `${NOMINATIM}/reverse?format=jsonv2&lat=${lat}&lon=${lon}`;
  try {
    const res = await fetch(url, {
      signal,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return "";
    const p = (await res.json()) as NominatimPlace;
    return shortName(p);
  } catch {
    return "";
  }
}
