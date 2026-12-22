import dayjs from 'dayjs';
import { useMemo } from 'react';

const OPEN_HOUR = 8;
const LAST_HOUR = 19;
const DAYS = 7;

/**
 * Doorstep slot grid (local time, India). Mirrors the API rule:
 * 08:00–19:00, at least 1 hour ahead, at most 14 days ahead.
 * value is an ISO string.
 */
export default function SlotPicker({ value, onChange }) {
  const days = useMemo(() => Array.from({ length: DAYS }, (_, i) => dayjs().startOf('day').add(i, 'day')), []);
  const selected = value ? dayjs(value) : null;
  const activeDay = selected ? selected.startOf('day') : days.find((d) => slotsFor(d).length) ?? days[1];
  const slots = slotsFor(activeDay);

  return (
    <div className="rm-slots">
      <div className="rm-slots__days">
        {days.map((d) => {
          const available = slotsFor(d).length > 0;
          const active = d.isSame(activeDay, 'day');
          return (
            <button
              type="button"
              key={d.valueOf()}
              disabled={!available}
              className={`rm-slot-day ${active ? 'rm-slot-day--active' : ''}`}
              onClick={() => onChange?.(slotsFor(d)[0].toISOString())}
            >
              <span>{d.isSame(dayjs(), 'day') ? 'Today' : d.format('ddd')}</span>
              <strong>{d.format('DD')}</strong>
              <span>{d.format('MMM')}</span>
            </button>
          );
        })}
      </div>
      <div className="rm-slots__times">
        {slots.length === 0 && <span className="rm-muted">No slots left on this day</span>}
        {slots.map((s) => (
          <button
            type="button"
            key={s.valueOf()}
            className={`rm-slot-time ${selected && s.isSame(selected) ? 'rm-slot-time--active' : ''}`}
            onClick={() => onChange?.(s.toISOString())}
          >
            {s.format('hh:mm A')}
          </button>
        ))}
      </div>
    </div>
  );
}

function slotsFor(day) {
  const earliest = dayjs().add(1, 'hour').add(5, 'minute');
  const out = [];
  for (let h = OPEN_HOUR; h <= LAST_HOUR; h += 1) {
    const s = day.hour(h).minute(0).second(0).millisecond(0);
    if (s.isAfter(earliest)) out.push(s);
  }
  return out;
}
