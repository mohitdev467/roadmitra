import { Alert, Avatar, Button, Drawer, Empty, Form, Input, Spin } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { TbSend, TbShieldLock } from 'react-icons/tb';
import { useAuth } from '@/app/hooks';
import { connectSocket } from '@/services/socket';
import { apiError, fromNow, initials } from '@/utils/format';
import { useMessagesQuery, useSendMessageMutation } from '../api/bookingApi';

/** In-app chat per booking. Phone numbers and UPI IDs are masked by the server to keep payments on-platform. */
export default function ChatDrawer({ booking, open, onClose, readOnly }) {
  const { user, accessToken } = useAuth();
  const { data = [], isLoading } = useMessagesQuery(booking.id, { skip: !open });
  const [send, { isLoading: sending }] = useSendMessageMutation();
  const [live, setLive] = useState([]);
  const [error, setError] = useState(null);
  const [form] = Form.useForm();
  const bottom = useRef(null);

  useEffect(() => {
    setLive([]);
  }, [data]);

  useEffect(() => {
    if (!open || !accessToken) return undefined;
    const socket = connectSocket(accessToken);
    socket.emit('booking:join', { bookingId: booking.id });
    const onMsg = (m) => {
      if (m.bookingId && m.bookingId !== booking.id) return;
      setLive((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
    };
    socket.on('chat:message', onMsg);
    return () => socket.off('chat:message', onMsg);
  }, [open, accessToken, booking.id]);

  const messages = [...data, ...live.filter((m) => !data.some((d) => d.id === m.id))];

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, open]);

  const submit = async ({ body }) => {
    setError(null);
    try {
      const msg = await send({ bookingId: booking.id, body: body.trim() }).unwrap();
      setLive((prev) => (prev.some((x) => x.id === msg.id) ? prev : [...prev, msg]));
      form.resetFields();
    } catch (e) {
      setError(apiError(e));
    }
  };

  return (
    <Drawer open={open} onClose={onClose} title={`Chat · #${booking.code}`} width={420} className="rm-chat" destroyOnHidden>
      <Alert
        type="info"
        showIcon
        icon={<TbShieldLock />}
        message="For your safety, phone numbers and UPI IDs are hidden. Always pay inside the app."
        className="rm-chat__notice"
      />
      <div className="rm-chat__list">
        {isLoading ? (
          <Spin />
        ) : messages.length === 0 ? (
          <Empty description="No messages yet. Say hello!" />
        ) : (
          messages.map((m) => {
            const mine = m.senderId === user?.id;
            return (
              <div key={m.id} className={`rm-chat__msg ${mine ? 'rm-chat__msg--mine' : ''}`}>
                {!mine && <Avatar size={28}>{initials(m.sender?.name)}</Avatar>}
                <div className="rm-chat__bubble">
                  {!mine && <strong>{m.sender?.name}</strong>}
                  <p>{m.body}</p>
                  <span>{fromNow(m.createdAt)}</span>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottom} />
      </div>
      {error && <Alert type="error" message={error} showIcon className="rm-mb-8" />}
      {!readOnly && (
        <Form form={form} onFinish={submit} className="rm-chat__composer">
          <Form.Item name="body" rules={[{ required: true, whitespace: true, message: '' }, { max: 1000 }]} noStyle>
            <Input.TextArea autoSize={{ minRows: 1, maxRows: 4 }} placeholder="Type a message…" maxLength={1000} onPressEnter={(e) => !e.shiftKey && (e.preventDefault(), form.submit())} />
          </Form.Item>
          <Button type="primary" htmlType="submit" icon={<TbSend />} loading={sending} aria-label="Send" />
        </Form>
      )}
    </Drawer>
  );
}
