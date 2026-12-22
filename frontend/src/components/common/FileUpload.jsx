import { App, Button, Space, Typography } from 'antd';
import { useRef, useState } from 'react';
import { TbCircleCheckFilled, TbCloudUpload, TbExternalLink, TbTrash } from 'react-icons/tb';
import { useAppStore } from '@/app/hooks';
import { uploadFile } from '@/services/http/baseApi';
import { apiError, fileUrl } from '@/utils/format';

const ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf';
const MAX_MB = 5;

/**
 * Antd-form compatible uploader: value is the "/uploads/..." path returned by the API.
 * Validates type and size in the browser; the API re-checks magic bytes.
 */
export default function FileUpload({ value, onChange, label = 'Upload file', accept = ACCEPT, size = 'middle', disabled }) {
  const store = useAppStore();
  const { message } = App.useApp();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!accept.split(',').includes(file.type)) return message.error('Only JPG, PNG, WEBP or PDF files are allowed');
    if (file.size > MAX_MB * 1024 * 1024) return message.error(`File must be smaller than ${MAX_MB} MB`);
    setBusy(true);
    try {
      const res = await uploadFile(file, store.getState);
      onChange?.(res.url);
      message.success('Uploaded');
    } catch (err) {
      message.error(apiError(err, 'Upload failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rm-upload">
      <input ref={input} type="file" accept={accept} hidden style={{ display: 'none' }} onChange={pick} />
      {value ? (
        <Space wrap size={8}>
          <Typography.Text className="rm-upload__done">
            <TbCircleCheckFilled /> Uploaded
          </Typography.Text>
          <Button size="small" type="link" href={fileUrl(value)} target="_blank" icon={<TbExternalLink />}>
            View
          </Button>
          {!disabled && (
            <>
              <Button size="small" onClick={() => input.current?.click()} loading={busy}>
                Replace
              </Button>
              <Button size="small" type="text" danger icon={<TbTrash />} onClick={() => onChange?.(undefined)} aria-label="Remove file" />
            </>
          )}
        </Space>
      ) : (
        <Button icon={<TbCloudUpload />} loading={busy} onClick={() => input.current?.click()} size={size} disabled={disabled} block>
          {label}
        </Button>
      )}
    </div>
  );
}
