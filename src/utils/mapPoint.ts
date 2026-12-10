export type MapPoint = { lat: number; lng: number };

export function readMapPoint(address: unknown): MapPoint | null {
  if (!address || typeof address !== 'object') return null;
  const a = address as { latitude?: unknown; longitude?: unknown };
  if (a.latitude == null || a.longitude == null || a.latitude === '' || a.longitude === '') return null;
  const lat = Number(a.latitude), lng = Number(a.longitude);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}
