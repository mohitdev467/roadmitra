import { Alert, Button, Space, Typography } from 'antd';
import { TbExternalLink, TbMailForward } from 'react-icons/tb';
import { dateTime } from '@/utils/format';
import { useLazyDevOutboxQuery } from '../api/authApi';

/**
 * Development helper: when SMTP keys are not configured the API keeps sent
 * emails in memory. This lets you click the real link from the email.
 * Hidden in production builds.
 */
export default function DevOutbox({ email, match }) {
  const [load, { data, isFetching, isError }] = useLazyDevOutboxQuery();
  if (!import.meta.env.DEV) return null;

  const mail = (data ?? []).find((m) => (!email || m.to === email) && (!match || m.subject.toLowerCase().includes(match)));
  const link = mail?.links?.find((l) => /reset-password|verify-email/.test(l));

  return (
    <Alert
      className="rm-dev-outbox"
      type="info"
      showIcon
      icon={<TbMailForward />}
      message="Dev mode: no SMTP configured"
      description={
        <Space direction="vertical" size={6} style={{ width: '100%' }}>
          <Typography.Text type="secondary">Emails are captured locally. Open the latest one to continue the flow.</Typography.Text>
          <Button size="small" loading={isFetching} onClick={() => load()}>
            Check dev inbox
          </Button>
          {isError && <Typography.Text type="danger">Dev inbox is not available (SMTP may be configured).</Typography.Text>}
          {data && !mail && <Typography.Text type="secondary">No matching email yet.</Typography.Text>}
          {mail && (
            <div className="rm-dev-outbox__mail">
              <strong>{mail.subject}</strong>
              <span>
                to {mail.to} · {dateTime(mail.at)}
              </span>
              {link && (
                <Button type="link" size="small" href={link} icon={<TbExternalLink />} style={{ padding: 0 }}>
                  Open link from email
                </Button>
              )}
            </div>
          )}
        </Space>
      }
    />
  );
}
