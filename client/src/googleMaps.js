// Google Maps helpers (used only when a Google Maps key is set on the server).
// If the key is missing, wrong or blocked, callers fall back to OpenStreetMap.

let loading = null;

/** Load the Google Maps JavaScript API once and return the `google.maps` namespace. */
export function loadGoogleMaps(key) {
  if (window.google?.maps?.importLibrary) return Promise.resolve(window.google.maps);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const cb = "__fzMapsReady";
    window[cb] = () => resolve(window.google.maps);
    const s = document.createElement("script");
    s.src =
      `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}` +
      `&loading=async&callback=${cb}&v=weekly&language=en&region=IN`;
    s.async = true;
    s.onerror = () => {
      loading = null;
      reject(new Error("Google Maps failed to load"));
    };
    document.head.appendChild(s);
    setTimeout(() => reject(new Error("Google Maps timed out")), 15000);
  });
  return loading;
}

/** Called by Google when the key is invalid / not allowed for this website. */
export function onGoogleAuthFailure(fn) {
  window.gm_authFailure = fn;
}

/**
 * Turn a map point into address parts using Google's Geocoding service.
 * Returns { house, area, landmark, pincode }.
 */
export async function googleReverseGeocode(key, { lat, lng }) {
  const maps = await loadGoogleMaps(key);
  const { Geocoder } = await maps.importLibrary("geocoding");
  const { results } = await new Geocoder().geocode({ location: { lat, lng } });
  if (!results?.length) throw new Error("no address found");

  const best = results.find((r) => !r.types.includes("plus_code")) || results[0];
  const get = (r, type) => r.address_components.find((c) => c.types.includes(type))?.long_name || "";
  const anywhere = (type) => results.map((r) => get(r, type)).find(Boolean) || "";

  const route = get(best, "route").replace(/^Unnamed Road$/i, "");
  const locality =
    get(best, "sublocality_level_2") ||
    get(best, "sublocality_level_1") ||
    get(best, "neighborhood") ||
    anywhere("sublocality_level_1") ||
    anywhere("neighborhood");
  const poi = results.find((r) => r.types.some((x) => x === "point_of_interest" || x === "establishment"));
  const poiName = poi?.address_components?.[0]?.long_name || "";

  return {
    house: [get(best, "street_number"), get(best, "premise"), get(best, "subpremise")].filter(Boolean).join(", "),
    // Locality / area name; if Google has none, use the road name instead.
    area: locality || route,
    street: locality ? route : "",
    landmark: poiName && !/^\d/.test(poiName) ? `Near ${poiName}` : "",
    pincode: anywhere("postal_code").replace(/\D/g, "").slice(0, 6),
  };
}
