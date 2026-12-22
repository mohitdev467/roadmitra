import { Card } from 'antd';

/** Card with a consistent header (icon + title + optional extra) used across dashboards. */
export default function SectionCard({ title, icon, extra, children, className = '', bodyClassName = '', ...rest }) {
  return (
    <Card
      className={`rm-card ${className}`}
      title={
        title ? (
          <span className="rm-card__title">
            {icon && <span className="rm-card__title-icon">{icon}</span>}
            {title}
          </span>
        ) : null
      }
      extra={extra}
      classNames={{ body: bodyClassName }}
      {...rest}
    >
      {children}
    </Card>
  );
}
