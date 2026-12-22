import { Tag } from 'antd';
import { STATUS_META } from '@/config/constants';

export default function StatusTag({ status }) {
  const meta = STATUS_META[status] ?? { label: status, color: 'default' };
  return (
    <Tag color={meta.color} className="rm-status-tag">
      {meta.label}
    </Tag>
  );
}
