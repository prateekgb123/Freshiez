import { LocateFixed, Map as MapIcon, Ban, CircleCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps, onGoogleAuthFailure } from "../googleMaps.js";

// Ranebennur city centre (approx.) — the map opens here if GPS isn't used.
const CENTER = { lat: 14.618, lng: 75.634 };
const WARN_KM = 8; // farther than this from the centre looks outside the city

export function distanceKm(a, b) {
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
 * Uses Google Maps when a key is set, otherwise (or if Google fails) OpenStreetMap.
 * value = { lat, lng } | null
 */
export default function LocationPicker({ t, value, onChange, googleKey, center = CENTER, radiusKm = WARN_KM }) {
  const [showMap, setShowMap] = useState(Boolean(value));
  const [engine, setEngine] = useState(googleKey ? "google" : "osm");
  const [status, setStatus] = useState(""); // "" | locating | denied | unsupported
  const mapEl = useRef(null);
  const pin = useRef(null); // { move(ll) } for the active map
  const cleanup = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // If Google rejects the key (wrong key / not allowed on this site), switch to OpenStreetMap.
  useEffect(() => {
    if (engine !== "google") return;
    onGoogleAuthFailure(() => setEngine("osm"));
  }, [engine]);

  // Create the map when it is first needed (or when switching engine).
  useEffect(() => {
    if (!showMap || !mapEl.current) return;
    let cancelled = false;
    const el = mapEl.current;
    const start = value ?? center;
    const set = (lat, lng) => onChangeRef.current({ lat: round(lat), lng: round(lng) });

    const startOsm = async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");
      if (cancelled) return;
      el.innerHTML = "";
      const map = L.map(el, { zoomControl: true, attributionControl: true }).setView([start.lat, start.lng], value ? 17 : 14);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "© OpenStreetMap",
      }).addTo(map);
      const icon = L.divIcon({ className: "map-pin", html: "<span></span>", iconSize: [30, 42], iconAnchor: [15, 40] });
      const marker = L.marker([start.lat, start.lng], { draggable: true, icon }).addTo(map);
      marker.on("dragend", () => {
        const p = marker.getLatLng();
        set(p.lat, p.lng);
      });
      map.on("click", (e) => {
        marker.setLatLng(e.latlng);
        set(e.latlng.lat, e.latlng.lng);
      });
      pin.current = {
        move: (ll) => {
          marker.setLatLng([ll.lat, ll.lng]);
          map.setView([ll.lat, ll.lng], 17);
        },
      };
      cleanup.current = () => map.remove();
      setTimeout(() => map.invalidateSize(), 150);
    };

    const startGoogle = async () => {
      try {
        const maps = await loadGoogleMaps(googleKey);
        const { Map } = await maps.importLibrary("maps");
        const { Marker } = await maps.importLibrary("marker");
        if (cancelled) return;
        el.innerHTML = "";
        const map = new Map(el, {
          center: start,
          zoom: value ? 17 : 14,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          clickableIcons: false,
          gestureHandling: "greedy",
        });
        const marker = new Marker({ position: start, map, draggable: true });
        marker.addListener("dragend", () => {
          const p = marker.getPosition();
          set(p.lat(), p.lng());
        });
        map.addListener("click", (e) => {
          marker.setPosition(e.latLng);
          set(e.latLng.lat(), e.latLng.lng());
        });
        pin.current = {
          move: (ll) => {
            marker.setPosition(ll);
            map.setCenter(ll);
            map.setZoom(17);
          },
        };
        cleanup.current = null;
      } catch {
        if (!cancelled) setEngine("osm"); // Google not available: use OpenStreetMap
      }
    };

    cleanup.current?.();
    cleanup.current = null;
    if (engine === "google") startGoogle();
    else startOsm();
    // The pin starts at the town centre; nothing is saved until the customer taps or drags.
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showMap, engine]);

  // Clean up when the form closes.
  useEffect(() => () => cleanup.current?.(), []);

  const useGps = () => {
    if (!("geolocation" in navigator)) return setStatus("unsupported");
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const ll = { lat: round(pos.coords.latitude), lng: round(pos.coords.longitude) };
        onChange(ll);
        pin.current?.move(ll); // if the map is already open, move the pin there too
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

  const far = value && distanceKm(center, value) > radiusKm;

  return (
    <div className="loc">
      <div className="loc__actions">
        <button type="button" className="btn btn--soft" onClick={useGps} disabled={status === "locating"}>
          <LocateFixed className="ico" aria-hidden="true" /> {status === "locating" ? t.locLocating : t.locUseGps}
        </button>
        {!showMap && (
          <button type="button" className="btn btn--ghost-sm" onClick={() => setShowMap(true)}>
            <MapIcon className="ico" aria-hidden="true" /> {t.locPick}
          </button>
        )}
      </div>

      {status === "denied" && <p className="loc__msg">{t.locDenied}</p>}
      {status === "unsupported" && <p className="loc__msg">{t.locUnsupported}</p>}

      {showMap && (
        <>
          <div className="loc__map" ref={mapEl} key={engine} />
          <p className="loc__hint">{t.locHint}</p>
        </>
      )}

      {value && (
        <div className={`loc__ok ${far ? "is-far" : ""}`}>
          <span>{far ? <Ban className="ico" aria-hidden="true" /> : <CircleCheck className="ico" aria-hidden="true" />} {far ? t.locFar : t.locAdded}</span>
          <button type="button" className="link-btn" onClick={() => onChange(null)}>
            {t.remove}
          </button>
        </div>
      )}
    </div>
  );
}
