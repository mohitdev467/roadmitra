import { App, Segmented, Switch, Tooltip } from 'antd';
import { useGeolocation } from '@/hooks/useGeolocation';
import { apiError } from '@/utils/format';
import { useMyMechanicProfileQuery, useSetOnlineMutation, useUpdateMechanicProfileMutation } from '../api/mechanicApi';
import { useMechanicLang } from '../hooks/useMechanicLang';

export function OnlineToggle({ compact = false }) {
  const { data: profile } = useMyMechanicProfileQuery();
  const [setOnline, { isLoading }] = useSetOnlineMutation();
  const { locate } = useGeolocation();
  const { message } = App.useApp();
  const { t } = useMechanicLang();

  const toggle = async (checked) => {
    try {
      let coords = {};
      if (checked) coords = await locate().catch(() => ({}));
      await setOnline({ isOnline: checked, ...coords }).unwrap();
      message.success(checked ? 'You are online. New requests will ring on this device.' : 'You are offline.');
    } catch (err) {
      message.error(apiError(err));
    }
  };

  return (
    <Tooltip title={profile?.walletBlocked ? 'Clear your wallet dues to go online' : t.goOnline}>
      <div data-tour="online-toggle" className={`rm-online-toggle ${profile?.isOnline ? 'rm-online-toggle--on' : ''}`}>
        <span className={`rm-dot ${profile?.isOnline ? 'rm-dot--on' : ''}`} />
        {!compact && <strong>{profile?.isOnline ? t.online : t.offline}</strong>}
        <Switch checked={!!profile?.isOnline} loading={isLoading} onChange={toggle} aria-label="Online status" />
      </div>
    </Tooltip>
  );
}

export function LanguageToggle() {
  const { lang } = useMechanicLang();
  const [update, { isLoading }] = useUpdateMechanicProfileMutation();
  const { message } = App.useApp();
  return (
    <Tooltip title="App language for job screens and voice alerts">
      <Segmented
        size="small"
        disabled={isLoading}
        value={lang}
        options={[
          { value: 'hi', label: 'हिं' },
          { value: 'en', label: 'EN' },
        ]}
        onChange={(v) =>
          update({ preferredLanguage: v })
            .unwrap()
            .catch((e) => message.error(apiError(e)))
        }
      />
    </Tooltip>
  );
}
