import { Card, Col, Row, Table, Tag } from 'antd';
import { TbAlertTriangle, TbBuildingStore, TbTool, TbWallet } from 'react-icons/tb';
import PageHeader from '@/components/common/PageHeader';
import StatCard from '@/components/common/StatCard';
import { money } from '@/utils/format';
import { usePartnerDuesQuery } from '../api/adminApi';

export default function AdminDues() {
  const { data, isFetching } = usePartnerDuesQuery(undefined, { pollingInterval: 60000 });
  const items = data?.items ?? [];

  const columns = [
    {
      title: 'Partner',
      key: 'n',
      render: (_, r) => (
        <div className="rm-cell-main">
          <span className={`rm-cell-icon ${r.ownerType === 'GARAGE' ? 'rm-tone-violet' : ''}`}>{r.ownerType === 'GARAGE' ? <TbBuildingStore /> : <TbTool />}</span>
          <div>
            <div className="rm-strong">{r.name}</div>
            <div className="rm-muted rm-text-xs">{r.ownerType === 'GARAGE' ? 'Garage' : 'Independent mechanic'}</div>
          </div>
        </div>
      ),
    },
    { title: 'Phone', dataIndex: 'phone', key: 'p', responsive: ['md'], render: (p) => (p ? <a href={`tel:+91${p}`}>+91 {p}</a> : '—') },
    { title: 'Dues', dataIndex: 'balance', key: 'b', align: 'right', render: (b) => <span className="rm-text-danger rm-strong">{money(-b)}</span> },
    { title: 'Status', dataIndex: 'blocked', key: 's', align: 'right', render: (b) => (b ? <Tag color="red">Jobs paused</Tag> : <Tag color="gold">Within limit</Tag>) },
  ];

  return (
    <div className="rm-page">
      <PageHeader
        icon={<TbWallet />}
        title="Partner dues"
        subtitle="Platform share from cash jobs not yet paid. Partners above the limit stop receiving jobs until they top up."
      />
      <Row gutter={[16, 16]} className="rm-mb-20 rm-equal-row">
        <Col xs={24} sm={8}>
          <StatCard title="Total outstanding" value={money(data?.totalDues)} icon={<TbWallet />} tone="amber" />
        </Col>
        <Col xs={12} sm={8}>
          <StatCard title="Partners blocked" value={items.filter((i) => i.blocked).length} icon={<TbAlertTriangle />} tone="rose" />
        </Col>
        <Col xs={12} sm={8}>
          <StatCard title="Dues limit" value={money(data?.duesLimit)} icon={<TbWallet />} tone="navy" info="Set with PARTNER_DUES_LIMIT on the server" />
        </Col>
      </Row>
      <Card className="rm-card" classNames={{ body: 'rm-card__body--flush' }}>
        <Table rowKey={(r) => `${r.ownerType}-${r.ownerId}`} columns={columns} dataSource={items} loading={isFetching} pagination={{ pageSize: 20, hideOnSinglePage: true }} locale={{ emptyText: 'No partner owes dues 🎉' }} scroll={{ x: 'max-content' }} />
      </Card>
    </div>
  );
}
