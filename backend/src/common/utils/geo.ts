const EARTH_RADIUS_KM = 6371;

const toRad = (deg: number) => (deg * Math.PI) / 180;

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

/**
 * SQL expression for great-circle distance (km) between :lat/:lng params and the given columns.
 * Paired with a bounding-box pre-filter so the (latitude, longitude) index can be used.
 */
export function haversineSql(latCol: string, lngCol: string): string {
  return `(${EARTH_RADIUS_KM} * acos(least(1, cos(radians(:lat)) * cos(radians(${latCol})) * cos(radians(${lngCol}) - radians(:lng)) + sin(radians(:lat)) * sin(radians(${latCol})))))`;
}

export function boundingBox(lat: number, lng: number, radiusKm: number) {
  const dLat = radiusKm / 111;
  const dLng = radiusKm / (111 * Math.cos(toRad(lat)) || 1);
  return { minLat: lat - dLat, maxLat: lat + dLat, minLng: lng - dLng, maxLng: lng + dLng };
}

export const round2 = (n: number) => Math.round(n * 100) / 100;
