import { Spin } from 'antd';

export default function FullPageLoader() {
  return (
    <div className="rm-fullpage-loader">
      <Spin size="large" />
    </div>
  );
}
