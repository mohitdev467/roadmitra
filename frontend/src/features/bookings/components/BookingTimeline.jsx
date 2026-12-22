import { Steps, Timeline } from 'antd';
import { STATUS_FLOW, STATUS_META } from '@/config/constants';
import { dateTime } from '@/utils/format';
import SectionCard from '@/components/common/SectionCard';
import { TbTimeline } from 'react-icons/tb';

export function BookingSteps({ status, isMechanic = false }) {
  if (status === 'CANCELLED') return null;
  const steps = isMechanic
    ? ['ACCEPTED', 'ARRIVED', 'QUOTED', 'IN_PROGRESS', 'PAID']
    : ['SEARCHING', 'ACCEPTED', 'ARRIVED', 'QUOTED', 'IN_PROGRESS', 'PAID'];
  const effective = status === 'COMPLETED' ? 'IN_PROGRESS' : status;
  const current = Math.max(0, steps.indexOf(effective));
  return (
    <div className="rm-steps">
      <Steps
        size="small"
        current={current}
        responsive={false}
        items={steps.map((s) => ({
          title: STATUS_META[s].label.replace('Mechanic ', ''),
        }))}
      />
    </div>
  );
}

export default function BookingTimeline({ timeline = [], isMechanic = false }) {
  const entries = isMechanic ? timeline.filter((t) => t.status !== 'SEARCHING') : timeline;
  if (!entries.length) return null;
  return (
    <SectionCard title="Timeline" icon={<TbTimeline />}>
      <Timeline
        className="rm-timeline"
        items={[...entries].reverse().map((t, i) => ({
          color: i === 0 ? 'green' : 'gray',
          children: (
            <div>
              <strong>{STATUS_META[t.status]?.label ?? t.status}</strong>
              <div className="rm-muted rm-text-sm">{t.note}</div>
              <div className="rm-muted rm-text-xs">{dateTime(t.at)}</div>
            </div>
          ),
        }))}
      />
    </SectionCard>
  );
}
