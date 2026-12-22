import { Alert, Button, Col, Descriptions, Result, Row, Skeleton, Space, Tag } from 'antd';
import { TbArrowLeft, TbCalendarEvent, TbClipboardList, TbMessageCircle, TbRosetteDiscountCheck } from 'react-icons/tb';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/app/hooks';
import MapView from '@/components/common/MapView';
import PageHeader from '@/components/common/PageHeader';
import SectionCard from '@/components/common/SectionCard';
import { VehicleIcon } from '@/components/common/ServiceIcon';
import StatusTag from '@/components/common/StatusTag';
import { BOOKING_TYPE_LABEL, LIVE_STATUSES, ROLE_HOME, VEHICLE_LABEL } from '@/config/constants';
import { apiError, dateTime, money } from '@/utils/format';
import { useBookingQuery } from '../api/bookingApi';
import BillCard from '../components/BillCard';
import BookingTimeline, { BookingSteps } from '../components/BookingTimeline';
import ChatDrawer from '../components/ChatDrawer';
import CustomerActions from '../components/CustomerActions';
import DemoMechanicPanel from '../components/DemoMechanicPanel';
import MechanicActions from '../components/MechanicActions';
import PartyCard from '../components/PartyCard';
import { ShareTripButton, SosButton } from '../components/SafetyActions';
import { useLiveMechanic } from '../hooks/useLiveMechanic';

export default function BookingDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const { data: b, isLoading, error } = useBookingQuery(id, { pollingInterval: 30000 });
  const liveLoc = useLiveMechanic(b && LIVE_STATUSES.includes(b.status) ? b : null);

  if (isLoading) return <Skeleton active paragraph={{ rows: 10 }} />;
  if (error || !b)
    return <Result status="404" title="Booking not found" subTitle={apiError(error)} extra={<Link to={`${ROLE_HOME[user.role]}/bookings`}>Back to bookings</Link>} />;

  const isCustomer = b.customerId === user.id;
  const isMechanic = b.mechanicId === user.id || (user.role === 'MECHANIC' && b.status === 'SEARCHING');
  const isParty = isCustomer || b.mechanicId === user.id;
  const live = LIVE_STATUSES.includes(b.status);
  const chatOpen = params.get('chat') === '1';
  const setChat = (open) => setParams(open ? { chat: '1' } : {}, { replace: true });

  const pins = [{ id: 'c', lat: b.latitude, lng: b.longitude, kind: 'customer', label: 'Service location' }];
  if (liveLoc && live) pins.push({ id: 'm', lat: liveLoc.lat, lng: liveLoc.lng, kind: 'mechanic', label: b.mechanic?.name ?? 'Mechanic' });

  return (
    <div className="rm-page">
      <PageHeader
        icon={<VehicleIcon type={b.vehicleType} />}
        title={
          <Space size={10} wrap>
            <span>#{b.code}</span>
            <StatusTag status={b.status} />
          </Space>
        }
        subtitle={`${BOOKING_TYPE_LABEL[b.type]} · ${VEHICLE_LABEL[b.vehicleType]} · ${dateTime(b.createdAt)}`}
        extra={
          <Space wrap>
            <Link to={`${ROLE_HOME[user.role]}/bookings`}>
              <Button icon={<TbArrowLeft />}>All bookings</Button>
            </Link>
            {isParty && b.mechanicId && (
              <Button icon={<TbMessageCircle />} onClick={() => setChat(true)}>
                Chat
              </Button>
            )}
            {isCustomer && live && <ShareTripButton booking={b} />}
            {isParty && live && <SosButton booking={b} />}
          </Space>
        }
      />

      <BookingSteps status={b.status} isMechanic={isMechanic} />

      <Row gutter={[20, 20]}>
        <Col xs={24} lg={15}>
          <Space direction="vertical" size={20} className="rm-w-100">
            <MapView
              center={{ lat: b.latitude, lng: b.longitude }}
              pins={pins}
              height={340}
              route={pins.length > 1 ? [pins[1], pins[0]] : undefined}
              radiusKm={b.status === 'SEARCHING' ? b.searchRadiusKm : undefined}
            />
            <SectionCard title="Request details" icon={<TbClipboardList />}>
              <Descriptions column={{ xs: 1, sm: 2 }} size="small" colon={false} className="rm-desc">
                <Descriptions.Item label="Problem" span={2}>
                  {b.issueDescription}
                </Descriptions.Item>
                <Descriptions.Item label="Address" span={2}>
                  {b.address}
                </Descriptions.Item>
                {b.serviceItem && (
                  <Descriptions.Item label="Service">
                    {isMechanic ? b.serviceItem.name : `${b.serviceItem.name} · ${money(b.serviceItem.basePrice)}`}
                  </Descriptions.Item>
                )}
                {b.scheduledAt && (
                  <Descriptions.Item label="Slot">
                    <TbCalendarEvent /> {dateTime(b.scheduledAt)}
                  </Descriptions.Item>
                )}
                <Descriptions.Item label="Vehicle">
                  {[b.vehicleModel, b.vehicleNumber].filter(Boolean).join(' · ') || VEHICLE_LABEL[b.vehicleType]}
                </Descriptions.Item>
                {b.distanceKm > 0 && <Descriptions.Item label="Distance">{b.distanceKm} km</Descriptions.Item>}
                {b.membershipId && (
                  <Descriptions.Item label="Membership">
                    <Tag color="purple" icon={<TbRosetteDiscountCheck />}>
                      RSA benefit applied
                    </Tag>
                  </Descriptions.Item>
                )}
                {b.garage && <Descriptions.Item label="Garage">{b.garage.name}</Descriptions.Item>}
              </Descriptions>
            </SectionCard>
            <BookingTimeline timeline={b.timeline} isMechanic={isMechanic} />
          </Space>
        </Col>

        <Col xs={24} lg={9}>
          <Space direction="vertical" size={20} className="rm-w-100 rm-sticky-col">
            {isCustomer && <CustomerActions b={b} />}
            {isCustomer && <DemoMechanicPanel b={b} />}
            {isMechanic && <MechanicActions b={b} />}
            {user.role === 'GARAGE_OWNER' && <MechanicActions b={b} readOnly />}
            {user.role === 'SUPER_ADMIN' && (
              <Alert type="info" showIcon message="Admin view" description="Use the Bookings list to cancel or investigate. Contacts are visible to admins." />
            )}
            {(isCustomer ? b.mechanicId : b.customer) && (
              <PartyCard booking={b} isCustomer={isCustomer} onChat={isParty && b.mechanicId ? () => setChat(true) : undefined} />
            )}
            {(!isMechanic || ['QUOTED', 'IN_PROGRESS', 'COMPLETED', 'PAID'].includes(b.status)) && (
              <BillCard
                b={b}
                showSplit={!isCustomer}
                title={['PAID', 'COMPLETED'].includes(b.status) ? 'Bill summary' : 'Estimated bill'}
              />
            )}
          </Space>
        </Col>
      </Row>

      {b.mechanicId && <ChatDrawer booking={b} open={chatOpen} onClose={() => setChat(false)} readOnly={!isParty || !['ACCEPTED', 'ARRIVED', 'QUOTED', 'IN_PROGRESS', 'COMPLETED'].includes(b.status)} />}
    </div>
  );
}
