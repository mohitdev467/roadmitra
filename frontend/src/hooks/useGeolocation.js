import { useCallback, useState } from 'react';

export function useGeolocation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const locate = useCallback(
    () =>
      new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
          const msg = 'Location is not supported on this device. Tap on the map to set your spot.';
          setError(msg);
          reject(new Error(msg));
          return;
        }
        setLoading(true);
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setLoading(false);
            setError(null);
            resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          },
          (err) => {
            setLoading(false);
            const msg =
              err.code === err.PERMISSION_DENIED
                ? 'Location permission denied. Tap on the map to set your spot.'
                : 'Could not detect your location. Tap on the map to set your spot.';
            setError(msg);
            reject(new Error(msg));
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
        );
      }),
    [],
  );

  return { locate, loading, error };
}

/** Best-effort reverse geocoding using OpenStreetMap Nominatim (free, rate limited). */
export async function reverseGeocode({ lat, lng }) {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=17`, {
      headers: { 'Accept-Language': 'en-IN' },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.display_name ?? null;
  } catch {
    return null;
  }
}

/** Address autocomplete (India only) for when GPS is off. */
export async function searchPlaces(query) {
  if (!query || query.trim().length < 3) return [];
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&limit=6&q=${encodeURIComponent(query.trim())}`,
      { headers: { 'Accept-Language': 'en-IN' } },
    );
    if (!res.ok) return [];
    const data = await res.json();
    return data.map((p) => ({ label: p.display_name, lat: Number(p.lat), lng: Number(p.lon) }));
  } catch {
    return [];
  }
}
