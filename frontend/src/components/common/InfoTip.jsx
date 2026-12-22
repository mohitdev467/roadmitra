import { Tooltip } from 'antd';
import { TbInfoCircle } from 'react-icons/tb';

export default function InfoTip({ title, placement = 'top' }) {
  return (
    <Tooltip title={title} placement={placement}>
      <TbInfoCircle className="rm-infotip" aria-label="More info" />
    </Tooltip>
  );
}
