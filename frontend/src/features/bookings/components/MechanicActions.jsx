import { Alert, App, Button, Card, Form, Input, Modal, Typography } from 'antd';
import { useState } from 'react';
import { TbCash, TbCheck, TbCircleCheck, TbMapPin, TbNavigation, TbX } from 'react-icons/tb';
import { useMechanicLang } from '@/features/mechanic/hooks/useMechanicLang';
import { apiError, money } from '@/utils/format';
import { digitsOnly, rules } from '@/utils/validators';
import {
  useAcceptBookingMutation,
  useArriveMutation,
  useCancelBookingMutation,
  useCashPaymentMutation,
  useCompleteBookingMutation,
} from '../api/bookingApi';
import QuoteBuilder from './QuoteBuilder';

function ReleaseButton({ b }) {
  const [cancel, { isLoading }] = useCancelBookingMutation();
  const [open, setOpen] = useState(false);
  const { message } = App.useApp();
  return (
    <>
      <Button type="text" danger icon={<TbX />} onClick={() => setOpen(true)} block>
        I can’t reach — release job
      </Button>
      <Modal
        open={open}
        title="Release this job?"
        okText="Release"
        okButtonProps={{ danger: true, loading: isLoading, htmlType: 'submit', form: 'rm-release-form' }}
        onCancel={() => setOpen(false)}
        destroyOnHidden
      >
        <Typography.Paragraph type="secondary">The request goes back to nearby mechanics. Frequent releases lower your ranking.</Typography.Paragraph>
        <Form
          id="rm-release-form"
          onFinish={async ({ reason }) => {
            try {
              await cancel({ id: b.id, reason: reason.trim() }).unwrap();
              message.success('Job released');
              setOpen(false);
            } catch (e) {
              message.error(apiError(e));
            }
          }}
        >
          <Form.Item name="reason" rules={rules.minText(3, 'Reason')}>
            <Input.TextArea rows={2} maxLength={300} placeholder="E.g. Bike broke down on the way" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}

/** Mechanic's job controls. Big buttons and Hindi labels by default for on-road use. */
export default function MechanicActions({ b, readOnly }) {
  const { t } = useMechanicLang();
  const [accept, { isLoading: accepting }] = useAcceptBookingMutation();
  const [arrive, { isLoading: arriving }] = useArriveMutation();
  const [complete, { isLoading: completing }] = useCompleteBookingMutation();
  const [cash, { isLoading: cashing }] = useCashPaymentMutation();
  const { modal, message } = App.useApp();

  const run = async (fn, ok) => {
    try {
      await fn();
      message.success(ok);
    } catch (e) {
      message.error(apiError(e));
    }
  };

  const nav = `https://www.google.com/maps/dir/?api=1&destination=${b.latitude},${b.longitude}`;

  if (readOnly)
    return (
      <Card className="rm-card rm-action">
        <Alert type="info" showIcon message="View only" description="Your mechanic updates this job from their app." />
      </Card>
    );

  let body = null;
  switch (b.status) {
    case 'SEARCHING':
      body = (
        <Button type="primary" size="large" block className="rm-accept-btn" icon={<TbCircleCheck />} loading={accepting} onClick={() => run(() => accept(b.id).unwrap(), 'Job accepted')}>
          {t.accept}
        </Button>
      );
      break;
    case 'ACCEPTED':
      body = (
        <>
          <Button size="large" block icon={<TbNavigation />} href={nav} target="_blank">
            {t.navigate}
          </Button>
          <Form layout="vertical" onFinish={({ otp }) => run(() => arrive({ id: b.id, otp }).unwrap(), 'OTP verified')}>
            <Form.Item name="otp" label={t.reached} extra={t.otpHint} rules={rules.otp} getValueFromEvent={digitsOnly}>
              <Input size="large" maxLength={4} inputMode="numeric" placeholder="• • • •" className="rm-otp-input" autoComplete="one-time-code" />
            </Form.Item>
            <Button type="primary" htmlType="submit" size="large" block loading={arriving} icon={<TbMapPin />}>
              {t.verify}
            </Button>
          </Form>
          <ReleaseButton b={b} />
        </>
      );
      break;
    case 'ARRIVED':
    case 'QUOTED':
      return (
        <>
          {b.status === 'QUOTED' && <Alert type="info" showIcon className="rm-mb-16" message="Waiting for the customer to approve your estimate." />}
          <QuoteBuilder b={b} />
        </>
      );
    case 'IN_PROGRESS':
      body = (
        <Button
          type="primary"
          size="large"
          block
          className="rm-accept-btn"
          icon={<TbCheck />}
          loading={completing}
          onClick={() =>
            modal.confirm({
              title: 'Work completed?',
              content: `Customer will be asked to pay ${money(b.totalAmount)}.`,
              onOk: () => run(() => complete(b.id).unwrap(), 'Marked as completed'),
            })
          }
        >
          {t.markDone}
        </Button>
      );
      break;
    case 'COMPLETED':
      body = (
        <>
          <div className="rm-total-banner">
            <span>Collect from customer</span>
            <strong>{money(b.totalAmount)}</strong>
          </div>
          <Alert type="info" showIcon message="Ask the customer to pay in the app. If cash, confirm below — platform share (customer lead + payment guarantee ke liye) wallet se auto-debit hoga." />
          <Button
            size="large"
            block
            icon={<TbCash />}
            loading={cashing}
            onClick={() =>
              modal.confirm({
                title: `Received ${money(b.totalAmount)} in cash?`,
                content: `${money(b.commissionAmount)} platform share wallet se katega. Ye fee customer lead, payment guarantee aur visit-fee safety ke liye hai — bina iske customer tak pahunch hi nahi sakte the.`,
                onOk: () => run(() => cash(b.id).unwrap(), 'Cash payment recorded'),
              })
            }
          >
            {t.collectedCash}
          </Button>
        </>
      );
      break;
    case 'PAID':
      body = <Alert type="success" showIcon message={`Paid · you earned ${money(b.partnerEarning)}`} />;
      break;
    case 'CANCELLED':
      body = <Alert type="info" showIcon message={b.cancelReason || 'Cancelled'} />;
      break;
    default:
  }

  return (
    <Card className="rm-card rm-action" data-tour="actions">
      <div className="rm-action__body">{body}</div>
    </Card>
  );
}
