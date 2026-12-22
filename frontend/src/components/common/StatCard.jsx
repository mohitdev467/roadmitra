import { Card, Typography } from 'antd';
import InfoTip from './InfoTip';

/** tone: orange | navy | teal | amber | rose | violet */
export default function StatCard({ title, value, icon, tone = 'orange', info, footer, onClick }) {
  return (
    <Card className={`rm-stat ${onClick ? 'rm-stat--clickable' : ''}`} variant="borderless" onClick={onClick}>
      <div className={`rm-stat__icon rm-tone-${tone}`}>{icon}</div>
      <div className="rm-stat__body">
        <div className="rm-stat__title">
          <Typography.Text type="secondary">{title}</Typography.Text>
          {info && <InfoTip title={info} />}
        </div>
        <div className="rm-stat__value">{value}</div>
        {footer && <div className="rm-stat__footer">{footer}</div>}
      </div>
    </Card>
  );
}
