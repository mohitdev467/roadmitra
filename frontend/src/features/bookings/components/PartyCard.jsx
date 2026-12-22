import { Avatar, Button, Card, Tag, Tooltip } from 'antd';
import { TbBuildingStore, TbMessageCircle, TbPhone, TbRosetteDiscountCheck, TbShieldCheck, TbStarFilled } from 'react-icons/tb';
import { LIVE_STATUSES } from '@/config/constants';
import { fileUrl, initials } from '@/utils/format';

/** The other side of the job (mechanic for customers, customer for partners) with trust badges. */
export default function PartyCard({ booking, isCustomer, onChat }) {
  const other = isCustomer ? booking.mechanic : booking.customer;
  if (!other) return null;
  const trust = booking.mechanicProfile;
  const live = LIVE_STATUSES.includes(booking.status);
  const canCall = live && other.phone && !other.phone.includes('X');

  return (
    <Card className="rm-card rm-party">
      <div className="rm-party__row">
        <Avatar size={56} src={fileUrl(other.avatarUrl)} className={isCustomer ? 'rm-avatar' : 'rm-avatar rm-avatar--teal'}>
          {initials(other.name)}
        </Avatar>
        <div className="rm-party__info">
          <span className="rm-muted rm-text-xs">{isCustomer ? 'Your mechanic' : 'Customer'}</span>
          <strong>{other.name}</strong>
          {isCustomer && trust && (
            <div className="rm-party__meta">
              <span>
                <TbStarFilled className="rm-star" /> {Number(trust.rating ?? 0).toFixed(1)} ({trust.ratingCount})
              </span>
              <span>{trust.totalJobs} jobs</span>
              <span>{trust.experienceYears} yrs exp.</span>
            </div>
          )}
        </div>
      </div>
      {isCustomer && trust && (
        <div className="rm-party__badges">
          {trust.kycVerified && (
            <Tag color="green" icon={<TbShieldCheck />}>
              KYC verified
            </Tag>
          )}
          {trust.policeVerified && (
            <Tag color="blue" icon={<TbRosetteDiscountCheck />}>
              Police verified
            </Tag>
          )}
          {trust.garage && (
            <Tooltip title={trust.garage.isVerified ? 'Verified partner garage' : 'Partner garage'}>
              <Tag color="purple" icon={<TbBuildingStore />}>
                {trust.garage.name}
              </Tag>
            </Tooltip>
          )}
        </div>
      )}
      <div className="rm-party__actions">
        {canCall && (
          <Button icon={<TbPhone />} href={`tel:+91${other.phone}`}>
            Call
          </Button>
        )}
        {onChat && (
          <Button icon={<TbMessageCircle />} onClick={onChat} type={canCall ? 'default' : 'primary'} ghost={!canCall}>
            Chat
          </Button>
        )}
      </div>
    </Card>
  );
}
