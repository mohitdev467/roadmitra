import { App, Button, Card, Empty, Modal, Select, Space, Tag, Typography } from 'antd';
import { useState } from 'react';
import { TbBolt, TbCalendarEvent, TbInbox, TbMapPin, TbUserCheck } from 'react-icons/tb';
import PageHeader from '@/components/common/PageHeader';
import { VehicleIcon } from '@/components/common/ServiceIcon';
import { VEHICLE_LABEL } from '@/config/constants';
import { useAssignBookingMutation, useGarageOpenRequestsQuery } from '@/features/bookings/api/bookingApi';
import { apiError, dateTime, fromNow } from '@/utils/format';
import { useMyGaragesQuery, useOwnerLiveQuery } from '../api/ownerApi';

export default function OwnerRequests() {
  const { data: requests = [], isFetching } = useGarageOpenRequestsQuery(undefined, { pollingInterval: 20000 });
  const { data: live = [] } = useOwnerLiveQuery(undefined, { pollingInterval: 30000 });
  const { data: garages = [] } = useMyGaragesQuery();
  const [assign, { isLoading }] = useAssignBookingMutation();
  const [target, setTarget] = useState(null);
  const [mechanicUserId, setMechanic] = useState();
  const { message } = App.useApp();

  const free = live.filter((m) => m.isAvailable);
  const blocked = garages.some((g) => g.walletBalance < 0);

  return (
    <div className="rm-page">
      <PageHeader
        icon={<TbInbox />}
        title="Nearby requests"
        subtitle="Requests near your garages. Assign one of your online mechanics."
        info="Only requests inside the current search radius of your garages are shown. Updates every 20 seconds."
        extra={isFetching ? <span className="rm-muted rm-text-sm">Refreshing…</span> : null}
      />
      {requests.length === 0 ? (
        <Card className="rm-card">
          <Empty description={blocked ? 'No requests. If a garage wallet is above the dues limit, it stops receiving requests.' : 'No open requests near your garages right now.'} />
        </Card>
      ) : (
        <div className="rm-request-grid">
          {requests.map((r) => (
            <Card key={r.id} className={`rm-request ${r.type === 'DOORSTEP' ? 'rm-request--doorstep' : ''}`}>
              <div className="rm-request__top">
                <span className="rm-request__icon">
                  <VehicleIcon type={r.vehicleType} />
                </span>
                <div className="rm-request__info">
                  <Space size={6} wrap>
                    <Tag color={r.type === 'DOORSTEP' ? 'purple' : 'red'} icon={r.type === 'DOORSTEP' ? <TbCalendarEvent /> : <TbBolt />}>
                      {r.type === 'DOORSTEP' ? 'Scheduled' : 'Emergency'}
                    </Tag>
                    <Tag bordered={false}>{VEHICLE_LABEL[r.vehicleType]}</Tag>
                  </Space>
                  <strong className="rm-request__title">{r.serviceItem?.name ?? r.issueDescription}</strong>
                  <span className="rm-muted rm-text-sm">Nearest: {r.nearestGarage?.name}</span>
                </div>
                <div className="rm-request__distance">
                  <strong>{r.distanceKm}</strong>
                  <span>km</span>
                </div>
              </div>
              <div className="rm-request__meta">
                <span>
                  <TbMapPin /> {r.address}
                </span>
                <span>{r.scheduledAt ? dateTime(r.scheduledAt) : fromNow(r.createdAt)}</span>
              </div>
              <Button type="primary" block size="large" icon={<TbUserCheck />} onClick={() => setTarget(r)} disabled={!free.length}>
                {free.length ? 'Assign mechanic' : 'No free mechanic online'}
              </Button>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={!!target}
        title={`Assign #${target?.code}`}
        okText="Assign"
        okButtonProps={{ disabled: !mechanicUserId, loading: isLoading }}
        onCancel={() => {
          setTarget(null);
          setMechanic(undefined);
        }}
        onOk={async () => {
          try {
            await assign({ id: target.id, mechanicUserId }).unwrap();
            message.success('Mechanic assigned');
            setTarget(null);
            setMechanic(undefined);
          } catch (e) {
            message.error(apiError(e));
          }
        }}
        destroyOnHidden
      >
        <Typography.Paragraph type="secondary">Only online, free mechanics from your team are listed.</Typography.Paragraph>
        <Select className="rm-w-100" size="large" placeholder="Select mechanic" value={mechanicUserId} onChange={setMechanic} options={free.map((m) => ({ value: m.userId, label: m.user?.name }))} />
      </Modal>
    </div>
  );
}
