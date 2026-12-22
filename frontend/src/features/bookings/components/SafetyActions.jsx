import { App, Button, Input, Modal, Space, Typography } from 'antd';
import { useState } from 'react';
import { TbBrandWhatsapp, TbCopy, TbShare3, TbSos } from 'react-icons/tb';
import { useGeolocation } from '@/hooks/useGeolocation';
import { apiError } from '@/utils/format';
import { useRaiseSosMutation, useShareBookingMutation } from '../api/bookingApi';

export function SosButton({ booking, block }) {
  const [raise, { isLoading }] = useRaiseSosMutation();
  const { locate } = useGeolocation();
  const { modal, message } = App.useApp();

  const trigger = () => {
    let note = '';
    modal.confirm({
      title: 'Send SOS to RoadMitra safety team?',
      icon: <TbSos className="rm-text-danger" size={26} />,
      content: (
        <Space direction="vertical" className="rm-w-100">
          <Typography.Text type="secondary">
            Our team is alerted instantly with your live location and will call you. In a medical or police emergency, also dial 112.
          </Typography.Text>
          <Input.TextArea rows={2} maxLength={500} placeholder="What’s wrong? (optional)" onChange={(e) => (note = e.target.value)} />
        </Space>
      ),
      okText: 'Send SOS',
      okButtonProps: { danger: true },
      onOk: async () => {
        const coords = await locate().catch(() => null);
        try {
          const res = await raise({ bookingId: booking.id, note: note.trim() || undefined, ...(coords ? { lat: coords.lat, lng: coords.lng } : {}) }).unwrap();
          message.success(res.duplicate ? 'SOS already active — our team is on it.' : 'SOS sent. Our safety team will call you right away.');
        } catch (e) {
          message.error(apiError(e));
        }
      },
    });
  };

  return (
    <Button danger type="primary" icon={<TbSos size={18} />} loading={isLoading} onClick={trigger} block={block} className="rm-sos-btn">
      SOS
    </Button>
  );
}

export function ShareTripButton({ booking, block }) {
  const [share, { isLoading }] = useShareBookingMutation();
  const [link, setLink] = useState(null);
  const { message } = App.useApp();

  const open = async () => {
    try {
      const res = await share(booking.id).unwrap();
      setLink(res.url);
    } catch (e) {
      message.error(apiError(e));
    }
  };

  const text = link ? `I booked a mechanic on RoadMitra. Track live: ${link}` : '';

  return (
    <>
      <Button icon={<TbShare3 />} loading={isLoading} onClick={open} block={block}>
        Share trip
      </Button>
      <Modal open={!!link} onCancel={() => setLink(null)} footer={null} title="Share live trip with family">
        <Typography.Paragraph type="secondary">
          Anyone with this link can see the mechanic’s name, verification and live location until the job ends. Your phone number is never shown.
        </Typography.Paragraph>
        <Space.Compact className="rm-w-100">
          <Input value={link ?? ''} readOnly />
          <Button
            icon={<TbCopy />}
            onClick={() =>
              navigator.clipboard
                ?.writeText(link)
                .then(() => message.success('Link copied'))
                .catch(() => message.info('Copy the link manually'))
            }
          >
            Copy
          </Button>
        </Space.Compact>
        <Space className="rm-mt-16" wrap>
          <Button icon={<TbBrandWhatsapp />} href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" className="rm-btn-whatsapp">
            WhatsApp
          </Button>
          {navigator.share && (
            <Button icon={<TbShare3 />} onClick={() => navigator.share({ title: 'RoadMitra live trip', text, url: link }).catch(() => undefined)}>
              More options
            </Button>
          )}
        </Space>
      </Modal>
    </>
  );
}
