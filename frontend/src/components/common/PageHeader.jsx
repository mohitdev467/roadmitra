import { Typography } from 'antd';
import InfoTip from './InfoTip';

export default function PageHeader({ title, subtitle, info, extra, icon }) {
  return (
    <div className="rm-page-header">
      <div className="rm-page-header__main">
        {icon && <div className="rm-page-header__icon">{icon}</div>}
        <div>
          <Typography.Title level={3} className="rm-page-header__title">
            {title}
            {info && <InfoTip title={info} />}
          </Typography.Title>
          {subtitle && <Typography.Text type="secondary">{subtitle}</Typography.Text>}
        </div>
      </div>
      {extra && <div className="rm-page-header__extra">{extra}</div>}
    </div>
  );
}
