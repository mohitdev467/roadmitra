import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useState } from 'react';
import { Circle, MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { palette } from '@/config/theme';

/** kind: customer | mechanic | garage | busy */
const GLYPH = {
  customer:
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>',
  // Rapido/Uber-style mechanic rider on bike icon
  mechanic:
    '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17.5" r="2.8"/><circle cx="18.5" cy="17.5" r="2.8"/><path d="M15 6a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" fill="currentColor" stroke="none"/><path d="M12 17.5V14l-3-3 4-3 2 3h3"/><path d="M5.5 17.5h6.5l2.5-4.5"/></svg>',
  busy:
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M22.7 19.3 13.6 10.2a5.5 5.5 0 0 0-7-7L9.8 6.4 7 9.2 3.8 6a5.5 5.5 0 0 0 7 7l9.1 9.1a2 2 0 0 0 2.8-2.8z"/></svg>',
  garage:
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M3 10 12 3l9 7v11h-5v-6H8v6H3z"/></svg>',
};

const icon = (kind) =>
  L.divIcon({
    className: '',
    html:
      kind === 'mechanic'
        ? `<div class="rm-rider-pin"><span class="rm-rider-pin__pulse"></span><span class="rm-rider-pin__badge">${GLYPH.mechanic}</span></div>`
        : `<div class="rm-pin rm-pin--${kind}"><span>${GLYPH[kind] ?? GLYPH.customer}</span></div>`,
    iconSize: kind === 'mechanic' ? [46, 46] : [40, 40],
    iconAnchor: kind === 'mechanic' ? [23, 23] : [20, 40],
    popupAnchor: [0, -28],
  });

function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

function FitTo({ pins, center, roadCoords }) {
  const map = useMap();
  const key = pins.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join('|') + `|${roadCoords?.length ?? 0}`;
  useEffect(() => {
    if (roadCoords && roadCoords.length > 2) {
      map.fitBounds(L.latLngBounds(roadCoords), { padding: [48, 48], maxZoom: 16 });
    } else if (pins.length > 1) {
      map.fitBounds(L.latLngBounds(pins.map((p) => [p.lat, p.lng])), { padding: [48, 48], maxZoom: 16 });
    } else {
      map.setView([center.lat, center.lng], map.getZoom() < 13 ? 14 : map.getZoom());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, center.lat, center.lng]);
  return null;
}

/**
 * OpenStreetMap + OSRM road-by-road routing (100% free, no API key).
 * Falls back to a dashed line if the public OSRM server is unreachable.
 */
export default function MapView({ center, pins = [], height = 360, onPick, route, radiusKm, className = '' }) {
  const [road, setRoad] = useState(null);
  const routeKey = route ? `${route[0].lat.toFixed(4)},${route[0].lng.toFixed(4)}->${route[1].lat.toFixed(4)},${route[1].lng.toFixed(4)}` : '';

  useEffect(() => {
    if (!route) {
      setRoad(null);
      return undefined;
    }
    let cancelled = false;
    const ctrl = new AbortController();
    const [from, to] = route;
    const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;

    fetch(url, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled) return;
        const best = data?.routes?.[0];
        const coords = best?.geometry?.coordinates;
        if (coords?.length > 1) {
          const km = best.distance / 1000;
          // Highway (>15 km) ~50 km/h, city ~22 km/h (or OSRM duration if reasonable)
          const etaMin = Math.max(3, Math.round(best.duration ? best.duration / 60 : (km / (km > 15 ? 50 : 22)) * 60));
          setRoad({
            positions: coords.map(([lng, lat]) => [lat, lng]),
            km: km < 1 ? `${Math.round(best.distance)} m` : `${km.toFixed(1)} km`,
            etaMin,
          });
        } else {
          setRoad(null);
        }
      })
      .catch(() => {
        if (!cancelled) setRoad(null);
      });

    return () => {
      cancelled = true;
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);

  return (
    <div className={`rm-map ${className}`} style={{ height, position: 'relative' }}>
      {road && (
        <div className="rm-map__eta">
          <strong>~{road.etaMin} min</strong>
          <span>{road.km} via road</span>
        </div>
      )}
      <MapContainer center={[center.lat, center.lng]} zoom={14} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {radiusKm ? (
          <Circle
            center={[center.lat, center.lng]}
            radius={radiusKm * 1000}
            pathOptions={{ color: palette.primary, weight: 1, fillColor: palette.primary, fillOpacity: 0.06, dashArray: '6 6' }}
          />
        ) : null}
        {road ? (
          <>
            <Polyline positions={road.positions} pathOptions={{ color: '#ffffff', weight: 8, opacity: 0.9 }} />
            <Polyline positions={road.positions} pathOptions={{ color: palette.primary, weight: 5, opacity: 0.95 }} />
          </>
        ) : route ? (
          <Polyline
            positions={[
              [route[0].lat, route[0].lng],
              [route[1].lat, route[1].lng],
            ]}
            pathOptions={{ color: palette.primary, weight: 4, dashArray: '8 8', opacity: 0.85 }}
          />
        ) : null}
        {pins.map((p) => (
          <Marker key={p.id} position={[p.lat, p.lng]} icon={icon(p.kind)}>
            {p.label && <Popup>{p.label}</Popup>}
          </Marker>
        ))}
        {onPick && <ClickHandler onPick={onPick} />}
        <FitTo pins={pins} center={center} roadCoords={road?.positions} />
      </MapContainer>
    </div>
  );
}
