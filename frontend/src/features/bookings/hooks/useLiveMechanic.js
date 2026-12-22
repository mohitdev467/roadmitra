import { useEffect, useState } from 'react';
import { useAuth } from '@/app/hooks';
import { connectSocket } from '@/services/socket';

/** Joins the booking room for live mechanic GPS; falls back to the last known location from the API. */
export function useLiveMechanic(booking) {
  const { accessToken } = useAuth();
  const [live, setLive] = useState(null);
  const bookingId = booking?.id;

  useEffect(() => {
    if (!bookingId || !accessToken) return undefined;
    const socket = connectSocket(accessToken);
    const join = () => socket.emit('booking:join', { bookingId });
    const onLoc = (p) => {
      if (p.bookingId === bookingId) setLive({ lat: p.lat, lng: p.lng });
    };
    join();
    socket.on('connect', join);
    socket.on('mechanic:location', onLoc);
    return () => {
      socket.off('connect', join);
      socket.off('mechanic:location', onLoc);
      socket.emit('booking:leave', { bookingId });
    };
  }, [bookingId, accessToken]);

  return live ?? booking?.mechanicLocation ?? null;
}
