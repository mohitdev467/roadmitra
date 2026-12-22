import { Empty } from 'antd';
import dayjs from 'dayjs';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { palette } from '@/config/theme';
import { money } from '@/utils/format';

export default function TrendChart({ data = [], height = 260 }) {
  if (!data.length) return <Empty description="No paid jobs in the last 14 days" style={{ padding: '40px 0' }} />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="rmTrend" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.primary} stopOpacity={0.35} />
            <stop offset="100%" stopColor={palette.primary} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={palette.border} vertical={false} />
        <XAxis dataKey="day" tickFormatter={(d) => dayjs(d).format('DD MMM')} tick={{ fontSize: 12, fill: palette.muted }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 12, fill: palette.muted }} axisLine={false} tickLine={false} />
        <Tooltip formatter={(v, name) => (name === 'revenue' ? money(v) : v)} labelFormatter={(d) => dayjs(d).format('DD MMM YYYY')} />
        <Area type="monotone" dataKey="revenue" stroke={palette.primary} strokeWidth={2.5} fill="url(#rmTrend)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
