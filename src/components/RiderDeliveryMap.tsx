import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

import type { MapPoint } from '../utils/mapPoint';

export default function RiderDeliveryMap({ destination, rider }: { destination: MapPoint; rider: MapPoint | null }) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const riderMarker = useRef<maplibregl.Marker | null>(null);
  const [failed, setFailed] = useState(false);
  const { lat, lng } = destination;

  useEffect(() => {
    if (!container.current) return;
    let instance: maplibregl.Map;
    try {
      instance = new maplibregl.Map({
        container: container.current,
        style: import.meta.env.VITE_MAP_STYLE_URL || 'https://tiles.openfreemap.org/styles/liberty',
        center: [lng, lat], zoom: 14,
      });
      instance.addControl(new maplibregl.NavigationControl());
      new maplibregl.Marker({ color: '#2563eb' }).setLngLat([lng, lat]).setPopup(new maplibregl.Popup().setText('Destino')).addTo(instance);
      map.current = instance;
    } catch { setFailed(true); return; }
    return () => { riderMarker.current?.remove(); riderMarker.current = null; map.current = null; instance.remove(); };
  }, [lat, lng]);

  useEffect(() => {
    if (!map.current) return;
    if (!rider) { riderMarker.current?.remove(); riderMarker.current = null; return; }
    if (!riderMarker.current) riderMarker.current = new maplibregl.Marker({ color: '#16a34a' }).setLngLat([rider.lng, rider.lat]).addTo(map.current);
    else riderMarker.current.setLngLat([rider.lng, rider.lat]);
  }, [rider, lat, lng]);

  const target = encodeURIComponent(`${lat},${lng}`);
  return <div style={{ marginTop: '1rem' }}>
    {failed ? <p>Mapa no disponible.</p> : <div ref={container} style={{ height: 220, borderRadius: 12, overflow: 'hidden' }} />}
    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', paddingTop: '.5rem' }}>
      <a href={`https://www.google.com/maps/dir/?api=1&destination=${target}`} target="_blank" rel="noopener noreferrer">Abrir Google Maps</a>
      <a href={`https://maps.apple.com/?daddr=${target}&dirflg=d`} target="_blank" rel="noopener noreferrer">Abrir Apple Maps</a>
    </div>
  </div>;
}
