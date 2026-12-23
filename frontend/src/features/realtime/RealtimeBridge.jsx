import { App, Button } from 'antd';
import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAuth } from '@/app/hooks';
import { ROLE_HOME, STATUS_META, VEHICLE_LABEL } from '@/config/constants';
import { mechanicStrings } from '@/features/mechanic/hooks/useMechanicLang';
import { chime, speak } from '@/features/mechanic/hooks/voiceAlert';
import { useMyMechanicProfileQuery } from '@/features/mechanic/api/mechanicApi';
import { baseApi } from '@/services/http/baseApi';
import { connectSocket, disconnectSocket, getSocket } from '@/services/socket';

/** Streams GPS to the server while a mechanic is online (throttled to one update every 5s). */
function MechanicTracker() {
  const { data: profile } = useMyMechanicProfileQuery();
  const last = useRef(0);

  useEffect(() => {
    if (!profile?.isOnline || !navigator.geolocation) return undefined;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (Date.now() - last.current < 5000) return;
        last.current = Date.now();
        getSocket()?.emit('mechanic:location', { lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => undefined,
      { enableHighAccuracy: true, maximumAge: 5000 },
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [profile?.isOnline]);

  return null;
}

/**
 * One socket per signed-in user. Server events become cache refreshes plus
 * user-facing notifications (and a spoken Hindi/English alert for mechanics).
 */
export default function RealtimeBridge() {
  const { accessToken, user } = useAuth();
  const dispatch = useAppDispatch();
  const { notification } = App.useApp();
  const navigate = useNavigate();
  const { data: mechanicProfile } = useMyMechanicProfileQuery(undefined, { skip: user?.role !== 'MECHANIC' });
  const langRef = useRef('hi');
  langRef.current = mechanicProfile?.preferredLanguage === 'en' ? 'en' : 'hi';

  useEffect(() => {
    if (!accessToken || !user) return undefined;
    const socket = connectSocket(accessToken);
    const home = ROLE_HOME[user.role];
    const invalidate = (tags) => dispatch(baseApi.util.invalidateTags(tags));
    const open = (path, key, label = 'Open') => (
      <Button
        size="small"
        type="primary"
        onClick={() => {
          if (key) notification.destroy(key);
          const targetPath = path.split('?')[0];
          if (window.location.pathname === targetPath && !path.includes('?')) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            navigate(path);
          }
        }}
      >
        {label}
      </Button>
    );

    const handlers = {
      'booking:updated': ({ bookingId, status }) => {
        invalidate([{ type: 'Booking', id: bookingId }, 'Bookings', 'Dashboard', 'Open', 'Mechanic', 'Wallet']);
        if (user.role === 'SUPER_ADMIN') return;
        const meta = STATUS_META[status];
        if (!meta) return;
        const key = `booking-${bookingId}`;
        const path = `${home}/bookings/${bookingId}`;
        const onPage = window.location.pathname === path;
        notification.info({
          key,
          message: meta.label,
          description: meta.hint,
          placement: 'bottomRight',
          duration: onPage ? 3 : 5,
          actions: onPage ? undefined : open(path, key),
        });
      },
      'booking:new': (p) => {
        invalidate(['Open']);
        if (user.role === 'MECHANIC') {
          const t = mechanicStrings[langRef.current];
          chime();
          setTimeout(() => speak(t.voiceNew(p.distanceKm ? Math.max(1, Math.round(p.distanceKm)) : null), langRef.current), 600);
        }
        const key = `new-${p.bookingId}`;
        notification.success({
          key,
          message: p.type === 'DOORSTEP' ? 'New scheduled service nearby' : 'New emergency request nearby',
          description: `${VEHICLE_LABEL[p.vehicleType]}${p.distanceKm ? ` · ${p.distanceKm} km away` : ''} · ${p.address}`,
          placement: 'topRight',
          duration: 15,
          actions: open(user.role === 'MECHANIC' ? '/mechanic' : '/owner/requests', key, 'View request'),
        });
      },
      'booking:taken': () => invalidate(['Open']),
      'booking:open': () => invalidate(['Open']),
      'booking:searching': (p) => {
        invalidate([{ type: 'Booking', id: p.bookingId }]);
        notification.open({
          key: `search-${p.bookingId}`,
          message: p.highwayMode ? 'Highway mode · searching up to 50 km' : 'Widening the search',
          description: `Now looking within ${p.radiusKm} km — ${p.notified} mechanic${p.notified === 1 ? '' : 's'} notified.`,
          placement: 'bottomRight',
          duration: 5,
        });
      },
      'booking:expired': (p) => {
        invalidate([{ type: 'Booking', id: p.bookingId }, 'Bookings']);
        notification.warning({
          key: `expired-${p.bookingId}`,
          message: 'No mechanic available right now',
          description: `${p.reason} You were not charged. Please try again in a few minutes.`,
          placement: 'bottomRight',
          duration: 0,
        });
      },
      'chat:notify': (p) => {
        invalidate([{ type: 'Chat', id: p.bookingId }]);
        const key = `chat-${p.bookingId}`;
        notification.open({
          key,
          message: `Message from ${p.from}`,
          description: p.preview,
          placement: 'bottomRight',
          actions: open(`${home}/bookings/${p.bookingId}?chat=1`, key),
        });
      },
      'sos:new': (p) => {
        invalidate(['Sos', 'Dashboard']);
        const key = `sos-${p.id}`;
        notification.error({
          key,
          message: `SOS · Booking #${p.bookingCode}`,
          description: `${p.raisedBy} (${p.role}) needs help${p.note ? `: ${p.note}` : ''}`,
          placement: 'topRight',
          duration: 0,
          actions: open('/admin/sos', key),
        });
        chime();
      },
      'sos:resolved': (p) => {
        invalidate(['Sos', 'Dashboard']);
        if (user.role === 'SUPER_ADMIN') return;
        notification.success({ message: 'Our safety team has responded', description: p.note, placement: 'bottomRight' });
      },
      'wallet:updated': () => invalidate(['Wallet', 'Dashboard', 'Mechanic', 'Garage']),
      'membership:activated': () => {
        invalidate(['Memberships', 'Dashboard', 'Me']);
        notification.success({ message: 'Membership activated', description: 'Your RSA benefits are live now.', placement: 'bottomRight' });
      },
    };

    Object.entries(handlers).forEach(([event, fn]) => socket.on(event, fn));
    return () => Object.entries(handlers).forEach(([event, fn]) => socket.off(event, fn));
  }, [accessToken, user, dispatch, notification, navigate]);

  useEffect(() => () => disconnectSocket(), []);

  return user?.role === 'MECHANIC' ? <MechanicTracker /> : null;
}
