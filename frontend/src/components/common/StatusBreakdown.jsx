import { Empty, Progress } from 'antd';
import { STATUS_FLOW, STATUS_META } from '@/config/constants';
import { palette } from '@/config/theme';

const ORDER = [...STATUS_FLOW, 'CANCELLED'];

export default function StatusBreakdown({ statuses = [] }) {
  const total = statuses.reduce((s, r) => s + r.count, 0);
  if (!total) return <Empty description="No bookings yet" image={Empty.PRESENTED_IMAGE_SIMPLE} />;
  const rows = [...statuses].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));
  return (
    <div className="rm-breakdown">
      {rows.map((r) => (
        <div key={r.status} className="rm-breakdown__row">
          <span className="rm-breakdown__label">{STATUS_META[r.status]?.label ?? r.status}</span>
          <Progress
            percent={Math.round((r.count / total) * 100)}
            showInfo={false}
            size="small"
            strokeColor={r.status === 'CANCELLED' ? palette.muted : r.status === 'PAID' ? palette.teal : palette.primary}
          />
          <span className="rm-breakdown__count">{r.count}</span>
        </div>
      ))}
    </div>
  );
}
