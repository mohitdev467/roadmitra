import { Divider, Tag, Tooltip } from 'antd';
import { TbAlertTriangle, TbReceipt, TbReceipt2 } from 'react-icons/tb';
import InfoTip from '@/components/common/InfoTip';
import SectionCard from '@/components/common/SectionCard';
import { fileUrl, money } from '@/utils/format';

function Line({ label, value, muted = true, strong, danger, extra }) {
  return (
    <div className={`rm-bill__line ${strong ? 'rm-bill__line--strong' : ''}`}>
      <span className={muted && !strong ? 'rm-muted' : ''}>
        {label} {extra}
      </span>
      <span className={danger ? 'rm-text-danger' : ''}>{value}</span>
    </div>
  );
}

/**
 * Transparent bill: visit + each approved line (with standard-rate flag and
 * bill photo) + convenience fee + carried dues − membership benefit.
 */
export default function BillCard({ b, showSplit = false, title = 'Bill summary' }) {
  const items = b.quoteItems ?? [];
  const quote = items.reduce((s, i) => s + Number(i.amount || 0), 0);
  const total = b.totalAmount || b.estimatedTotal || Math.max(0, b.visitFee + quote + b.platformFee + (b.previousDues || 0) - (b.membershipDiscount || 0));

  return (
    <SectionCard
      title={title}
      icon={<TbReceipt />}
      extra={<InfoTip title="Visit & inspection + approved estimate + convenience fee. Parts above ₹500 always come with the shop bill." />}
    >
      <div className="rm-bill">
        <Line label={`Visit & inspection${b.distanceKm ? ` (${b.distanceKm} km)` : ''}`} value={money(b.visitFee)} />
        {items.map((q, i) => (
          <Line
            key={`${q.title}-${i}`}
            label={
              <>
                {q.title}
                {q.kind === 'PART' && (
                  <Tag bordered={false} className="rm-mini-tag">
                    Part
                  </Tag>
                )}
              </>
            }
            extra={
              <>
                {q.aboveStandard && (
                  <Tooltip title={`Above our standard rate (up to ${money(q.standardMax)}). You can ask the mechanic or decline.`}>
                    <Tag color="orange" icon={<TbAlertTriangle />} className="rm-mini-tag">
                      Above standard
                    </Tag>
                  </Tooltip>
                )}
                {q.billPhotoUrl && (
                  <a href={fileUrl(q.billPhotoUrl)} target="_blank" rel="noreferrer" className="rm-bill__photo">
                    <TbReceipt2 /> Shop bill
                  </a>
                )}
              </>
            }
            value={money(q.amount)}
          />
        ))}
        <Line
          label="Convenience fee"
          value={money(b.platformFee)}
          extra={
            <InfoTip title="Ye fee mechanic ko nahi milti. Platform isse verified mechanic matching, live tracking, OTP safety, digital bill aur price protection (standard-rate check), 24×7 support aur SOS par lagata hai. RSA members ke liye ye fee FREE hai." />
          }
        />
        {!showSplit && (
          <div className="rm-muted rm-text-xs" style={{ marginTop: -2 }}>
            Convenience fee mechanic ko nahi jaati — ye platform ki verified matching, live tracking, safety aur support ki fee hai. RSA membership par FREE.
          </div>
        )}
        {b.previousDues > 0 && <Line label="Previous dues (cancellation)" value={money(b.previousDues)} />}
        {b.membershipDiscount > 0 && <Line label="RSA membership benefit" value={`− ${money(b.membershipDiscount)}`} danger={false} />}
        <Divider className="rm-bill__divider" />
        <Line label="Total" value={<span className="rm-bill__total">{money(total)}</span>} strong />
        {showSplit && b.commissionAmount > 0 && (
          <>
            <Line label={`Platform share (${b.commissionPercent}% + fee)`} value={`− ${money(b.commissionAmount)}`} danger />
            <Line label="Partner earning" value={<span className="rm-text-success">{money(b.partnerEarning)}</span>} strong />
            <div className="rm-muted rm-text-xs">
              Platform share ke badle aapko ready customer, guaranteed payment, estimate decline hone par bhi visit fee, membership waiver ka kharcha platform bear karta hai (aapki earning kam nahi hoti), aur zero marketing kharcha milta hai.
            </div>
          </>
        )}
        {b.paymentMethod && (
          <Tag color="green" className="rm-bill__paid">
            Paid via {b.paymentMethod}
          </Tag>
        )}
      </div>
    </SectionCard>
  );
}
