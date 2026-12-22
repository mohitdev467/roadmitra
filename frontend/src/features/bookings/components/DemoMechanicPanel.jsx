import { App, Button, Card } from 'antd';
import { TbFlask, TbPlayerPlay } from 'react-icons/tb';
import { apiError } from '@/utils/format';
import { useDemoAdvanceMutation } from '../api/bookingApi';

export const DEMO_MODE = import.meta.env.DEV || import.meta.env.VITE_DEMO_MODE === 'true';

const STEPS = {
  SEARCHING: { label: 'Find a demo mechanic', hint: 'The nearest demo mechanic moves next to you and accepts. Watch them drive in on the map.' },
  ACCEPTED: { label: 'Mechanic arrives (auto OTP)', hint: 'Skips the drive and verifies your OTP on the mechanic’s side.' },
  ARRIVED: { label: 'Mechanic sends estimate', hint: 'A digital estimate with labour and a small spare part. You approve or decline it.' },
  IN_PROGRESS: { label: 'Mechanic completes work', hint: 'Marks the repair as done so you can pay the bill.' },
};

/** Dev-only helper that plays the mechanic's part so one person can test the full customer journey. */
export default function DemoMechanicPanel({ b }) {
  const { message } = App.useApp();
  const [advance, { isLoading }] = useDemoAdvanceMutation();
  const step = STEPS[b.status];
  if (!DEMO_MODE || !step) return null;

  const run = () =>
    advance(b.id)
      .unwrap()
      .then((r) => message.success(r.message))
      .catch((e) => message.error(apiError(e)));

  return (
    <Card className="rm-card rm-demo-panel" size="small">
      <div className="rm-demo-panel__head">
        <span className="rm-demo-panel__icon">
          <TbFlask />
        </span>
        <div>
          <strong>Demo mode</strong>
          <span>Plays the mechanic’s side for testing</span>
        </div>
      </div>
      <p className="rm-demo-panel__hint">{step.hint}</p>
      <Button block type="dashed" icon={<TbPlayerPlay />} loading={isLoading} onClick={run}>
        {step.label}
      </Button>
    </Card>
  );
}
