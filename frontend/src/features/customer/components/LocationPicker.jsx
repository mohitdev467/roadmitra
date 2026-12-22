import { Alert, AutoComplete, Button, Input } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { TbCurrentLocation, TbMapPin, TbSearch } from 'react-icons/tb';
import MapView from '@/components/common/MapView';
import { useDebounce } from '@/hooks/useDebounce';
import { reverseGeocode, searchPlaces, useGeolocation } from '@/hooks/useGeolocation';

/**
 * GPS first, then address search (OpenStreetMap) or tap-on-map as fallback.
 * Calls onChange({ lat, lng, address }).
 */
export default function LocationPicker({ value, onChange, pins = [], radiusKm, mapHeight = 300 }) {
  const { locate, loading, error } = useGeolocation();
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState([]);
  const [searching, setSearching] = useState(false);
  const q = useDebounce(query, 450);
  const tried = useRef(false);

  const setPoint = async (lat, lng, address) => {
    onChange({ lat, lng, address: address ?? value?.address ?? 'Locating address…' });
    if (!address) {
      const name = await reverseGeocode({ lat, lng });
      onChange({ lat, lng, address: name ?? `Pinned location (${lat.toFixed(5)}, ${lng.toFixed(5)})` });
    }
  };

  const useGps = () =>
    locate()
      .then((p) => setPoint(p.lat, p.lng))
      .catch(() => undefined);

  useEffect(() => {
    if (tried.current || value) return;
    tried.current = true;
    useGps();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let alive = true;
    if (q.trim().length < 3) {
      setOptions([]);
      return undefined;
    }
    setSearching(true);
    searchPlaces(q).then((list) => {
      if (!alive) return;
      setSearching(false);
      setOptions(list.map((p, i) => ({ value: `${i}`, label: p.label, place: p })));
    });
    return () => {
      alive = false;
    };
  }, [q]);

  const center = value ?? { lat: 18.5308, lng: 73.8475 };

  return (
    <div className="rm-location">
      <div className="rm-location__bar">
        <AutoComplete
          className="rm-location__search"
          options={options}
          value={query}
          onChange={setQuery}
          onSelect={(_, opt) => {
            setQuery('');
            setPoint(opt.place.lat, opt.place.lng, opt.place.label);
          }}
          notFoundContent={searching ? 'Searching…' : q.length >= 3 ? 'No places found' : null}
        >
          <Input prefix={<TbSearch />} placeholder="Search area, street or landmark" allowClear size="large" />
        </AutoComplete>
        <Button size="large" icon={<TbCurrentLocation />} loading={loading} onClick={useGps}>
          <span className="rm-hide-xs">Use my location</span>
        </Button>
      </div>
      {error && !value && <Alert type="warning" showIcon message={error} className="rm-mb-8" />}
      <MapView
        center={center}
        height={mapHeight}
        radiusKm={value ? radiusKm : undefined}
        pins={[...(value ? [{ id: 'me', lat: value.lat, lng: value.lng, kind: 'customer', label: 'You are here' }] : []), ...pins]}
        onPick={(lat, lng) => setPoint(lat, lng)}
      />
      <div className="rm-location__address">
        <TbMapPin />
        <span>{value?.address ?? 'Tap on the map or search to set the service location'}</span>
      </div>
    </div>
  );
}
