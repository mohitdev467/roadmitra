import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';
import { Circle, MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { palette } from '@/config/theme';

/** kind: customer | mechanic | garage | busy */
const GLYPH = {
  customer: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>',
  mechanic: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M22.7 19.3 13.6 10.2a5.5 5.5 0 0 0-7-7L9.8 6.4 7 9.2 3.8 6a5.5 5.5 0 0 0 7 7l9.1 9.1a2 2 0 0 0 2.8-2.8z"/></svg>',
  busy: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M22.7 19.3 13.6 10.2a5.5 5.5 0 0 0-7-7L9.8 6.4 7 9.2 3.8 6a5.5 5.5 0 0 0 7 7l9.1 9.1a2 2 0 0 0 2.8-2.8z"/></svg>',
  garage: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M3 10 12 3l9 7v11h-5v-6H8v6H3z"/></svg>',
};

const icon = (kind) =>
  L.divIcon({
    className: '',
    html: `<div class="rm-pin rm-pin--${kind}"><span>${GLYPH[kind] ?? GLYPH.customer}</span></div>`,
    iconSize: [40, 40],
    iconAnchor: [20, 40],
    popupAnchor: [0, -36],
  });

function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

function FitTo({ pins, center }) {
  const map = useMap();
  const key = pins.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join('|');
  useEffect(() => {
    if (pins.length > 1) {
      map.fitBounds(L.latLngBounds(pins.map((p) => [p.lat, p.lng])), { padding: [48, 48], maxZoom: 16 });
    } else {
      map.setView([center.lat, center.lng], map.getZoom() < 13 ? 14 : map.getZoom());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, center.lat, center.lng]);
  return null;
}

/** OpenStreetMap based map (free, no API key). Swap the TileLayer for Google/Mappls tiles in production if needed. */
export default function MapView({ center, pins = [], height = 360, onPick, route, radiusKm, className = '' }) {
  return (
    <div className={`rm-map ${className}`} style={{ height }}>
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
        {pins.map((p) => (
          <Marker key={p.id} position={[p.lat, p.lng]} icon={icon(p.kind)}>
            {p.label && <Popup>{p.label}</Popup>}
          </Marker>
        ))}
        {route && (
          <Polyline
            positions={[
              [route[0].lat, route[0].lng],
              [route[1].lat, route[1].lng],
            ]}
            pathOptions={{ color: palette.primary, weight: 4, dashArray: '8 8', opacity: 0.85 }}
          />
        )}
        {onPick && <ClickHandler onPick={onPick} />}
        <FitTo pins={pins} center={center} />
      </MapContainer>
    </div>
  );
}
