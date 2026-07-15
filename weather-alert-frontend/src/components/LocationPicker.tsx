import { PlaceResult, reverseGeocode, searchPlaces } from "@/lib/geocode";
import { GeoPoint } from "@/lib/types";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { PinIcon, SearchIcon } from "./icons";

// Leaflet touches `window` and is heavy, so the map is code-split and loads
// only when the user opens it- the search path (primary) stays lightweight.
const MapView = lazy(() => import("./MapView"));

const mapSkeleton = (
  <div className="flex h-[260px] items-center justify-center rounded-lg border border-line bg-panel2 text-sm text-dim">
    Loading map…
  </div>
);

export function LocationPicker({
  value,
  onChange,
}: {
  value: GeoPoint;
  onChange: (loc: GeoPoint) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Debounced search as the user types (respects Nominatim's rate policy).
  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      setSearched(false);
      return;
    }
    const handle = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setSearching(true);
      setError(null);
      try {
        const found = await searchPlaces(query, controller.signal);
        setResults(found);
        setSearched(true);
      } catch (err) {
        if ((err as Error).name !== "AbortError")
          setError("Search failed, try again.");
      } finally {
        setSearching(false);
      }
    }, 450);
    return () => clearTimeout(handle);
  }, [query]);

  const select = (place: PlaceResult) => {
    onChange({ lat: place.lat, lon: place.lon, name: place.name });
    setQuery("");
    setResults([]);
    setSearched(false);
  };

  // Clicking the map picks a point; reverse-geocode to name it.
  const pickFromMap = async (lat: number, lon: number) => {
    onChange({ lat, lon, name: value.name });
    const name = await reverseGeocode(lat, lon);
    onChange({ lat, lon, name: name || undefined });
  };

  return (
    <div>
      <span className="mb-1.5 block text-xs text-dim">Location</span>

      <div className="relative">
        <SearchIcon
          size={16}
          className="pointer-events-none absolute left-3 top-3 text-dim"
        />
        <input
          className="field-input pl-9"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search for a city or place…"
          aria-label="Search location"
          autoComplete="off"
        />
        {searching && (
          <span className="absolute right-3 top-3 h-3.5 w-3.5 animate-spin rounded-full border-2 border-line border-t-accent" />
        )}
      </div>

      {error && (
        <div className="mt-2.5 rounded-lg border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
          {error}
        </div>
      )}

      {results.length > 0 && (
        <ul className="mt-2 max-h-60 overflow-y-auto rounded-lg border border-line bg-panel2 p-1">
          {results.map((r, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => select(r)}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-accent hover:bg-accent/10"
              >
                <PinIcon size={15} />
                <span className="min-w-0">
                  <span className="block text-sm text-ink">{r.name}</span>
                  <span className="block truncate text-xs text-dim">
                    {r.displayName}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {searched && !searching && results.length === 0 && !error && (
        <div className="mt-2 rounded-lg border border-line bg-panel2 px-3 py-2.5 text-sm text-dim">
          No places found for &ldquo;{query}&rdquo;.
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-accent/25 bg-accent/10 px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span aria-hidden>📍</span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold">
              {value.name ?? "Selected point"}
            </span>
            <span className="block text-xs text-dim">
              {value.lat.toFixed(4)}, {value.lon.toFixed(4)}
            </span>
          </span>
        </div>
        <button
          type="button"
          className="btn-ghost shrink-0 whitespace-nowrap"
          onClick={() => setShowMap((v) => !v)}
          aria-expanded={showMap}
        >
          {showMap ? "Hide map" : "Fine-tune on map"}
        </button>
      </div>

      {showMap && (
        <div className="mt-3">
          <Suspense fallback={mapSkeleton}>
            <MapView lat={value.lat} lon={value.lon} onPick={pickFromMap} />
          </Suspense>
          <p className="mt-1.5 text-xs text-dim">
            Click anywhere on the map to drop a pin.
          </p>
        </div>
      )}
    </div>
  );
}
