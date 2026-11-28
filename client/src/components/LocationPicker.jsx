import { useEffect, useRef, useState } from "react";

// Ranebennur city centre (approx.) — the map opens here if GPS isn't used.
const CENTER = { lat: 14.618, lng: 75.634 };
const WARN_KM = 8; // farther than this from the centre looks outside the city

function distanceKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

const round = (n) => Math.round(n * 1e6) / 1e6;

/**
 * Lets the customer share their exact delivery spot:
 * "Use my current location" (GPS) or tap / drag the pin on a map.
 * value = { lat, lng } | null
 */
export default function LocationPicker({ t, value, onChange }) {
  const [showMap, setShowMap] = useState(Boolean(value));
  const [status, setStatus] = useState(""); // "" | locating | denied | unsupported
  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  // Create the map (Leaflet is loaded only when the map is first needed).
  useEffect(() => {
    if (!showMap || mapRef.current) return;
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");
      if (cancelled || !mapEl.current) return;
      const start = value ?? CENTER;
      const map = L.map(mapEl.current, { zoomControl: true, attributionControl: true }).setView(
        [start.lat, start.lng],
        value ? 17 : 14
      );
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "© OpenStreetMap",
      }).addTo(map);
      const icon = L.divIcon({ className: "map-pin", html: "<span></span>", iconSize: [30, 42], iconAnchor: [15, 40] });
      const marker = L.marker([start.lat, start.lng], { draggable: true, icon }).addTo(map);
      const set = (ll) => onChange({ lat: round(ll.lat), lng: round(ll.lng) });
      marker.on("dragend", () => set(marker.getLatLng()));
      map.on("click", (e) => {
        marker.setLatLng(e.latlng);
        set(e.latlng);
      });
      // The pin starts at the town centre; nothing is saved until the customer taps or drags.
      mapRef.current = map;
      markerRef.current = marker;
      setTimeout(() => map.invalidateSize(), 150);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showMap]);

  // Clean up when the form closes.
  useEffect(
    () => () => {
      mapRef.current?.remove();
      mapRef.current = null;
    },
    []
  );

  const useGps = () => {
    if (!("geolocation" in navigator)) return setStatus("unsupported");
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const ll = { lat: round(pos.coords.latitude), lng: round(pos.coords.longitude) };
        onChange(ll);
        // If the map is already open, move the pin there too.
        markerRef.current?.setLatLng([ll.lat, ll.lng]);
        mapRef.current?.setView([ll.lat, ll.lng], 17);
        setShowMap(true);
        setStatus("");
      },
      () => {
        setStatus("denied");
        setShowMap(true);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  };

  const far = value && distanceKm(CENTER, value) > WARN_KM;

  return (
    <div className="loc">
      <div className="loc__actions">
        <button type="button" className="btn btn--soft" onClick={useGps} disabled={status === "locating"}>
          <span aria-hidden="true">◎</span> {status === "locating" ? t.locLocating : t.locUseGps}
        </button>
        {!showMap && (
          <button type="button" className="btn btn--ghost-sm" onClick={() => setShowMap(true)}>
            🗺️ {t.locPick}
          </button>
        )}
      </div>

      {status === "denied" && <p className="loc__msg">{t.locDenied}</p>}
      {status === "unsupported" && <p className="loc__msg">{t.locUnsupported}</p>}

      {showMap && (
        <>
          <div className="loc__map" ref={mapEl} />
          <p className="loc__hint">{t.locHint}</p>
        </>
      )}

      {value && (
        <div className={`loc__ok ${far ? "is-far" : ""}`}>
          <span>{far ? "⚠️ " + t.locFar : "✅ " + t.locAdded}</span>
          <button type="button" className="link-btn" onClick={() => onChange(null)}>
            {t.remove}
          </button>
        </div>
      )}
    </div>
  );
}
