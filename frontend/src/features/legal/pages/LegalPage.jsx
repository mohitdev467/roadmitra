import { Result } from 'antd';
import { Link, NavLink, useParams } from 'react-router-dom';
import Seo from '@/components/common/Seo';
import { SUPPORT_EMAIL } from '@/config/constants';
import PublicFooter from '@/features/landing/components/PublicFooter';
import PublicHeader from '@/features/landing/components/PublicHeader';

const UPDATED = '1 December 2026';

const DOCS = {
  terms: {
    title: 'Terms of Service',
    sections: [
      ['The service', 'RoadMitra is a marketplace that connects vehicle owners with independent, verified mechanics and partner garages. Repairs are performed by partners; RoadMitra handles discovery, pricing rules, payments and support.'],
      ['Your account', 'You must be 18+ and give accurate details. Keep your password private. One active booking is allowed at a time.'],
      ['Pricing', 'Every emergency visit has a visit & inspection fee plus a convenience fee. Repairs and parts are charged only as per the digital estimate you approve in the app. Doorstep packages have a fixed price; extra work needs your approval.'],
      ['Payments', 'Pay inside the app (UPI, cards, net banking) or in cash confirmed by the mechanic in the app. Payments made outside the app, including to personal UPI IDs, are not covered by RoadMitra.'],
      ['Fair use', 'Fake requests, abuse of partners or repeated cancellations may lead to fees or account suspension. More than 3 customer cancellations in 24 hours temporarily blocks new bookings.'],
      ['Liability', 'Partners are responsible for the quality of their work. Report problems within 48 hours and we will mediate, re-assign or refund as per the Refund Policy.'],
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    sections: [
      ['What we collect', 'Name, email, phone, vehicle details, booking location and payment references. Partners additionally share KYC documents.'],
      ['Why', 'To dispatch the nearest mechanic, show live tracking, process payments, prevent fraud and keep you safe (SOS).'],
      ['Sharing', 'Your phone number is visible to the assigned partner only while a job is active. Shared trip links show the mechanic and location, never your phone number.'],
      ['Location', 'We use your location only for bookings. Partners share location while online so customers can track them.'],
      ['Storage & security', 'Data is encrypted in transit; documents are stored on access-controlled servers. Passwords are hashed and never stored in plain text.'],
      ['Your rights', `Request a copy or deletion of your data at ${SUPPORT_EMAIL}. KYC records may be retained as required by law.`],
    ],
  },
  'refund-policy': {
    title: 'Cancellation & Refund Policy',
    sections: [
      ['Free cancellation', 'Free while we are searching, and within 2 minutes after a mechanic accepts. Doorstep slots can be cancelled free until 2 hours before the slot.'],
      ['Late cancellation', 'After the free window, a cancellation fee (₹49 bike, ₹59 auto, ₹79 car, ₹149 truck) is added to your next booking. It compensates the mechanic’s travel.'],
      ['No estimate', 'If the mechanic has arrived but does not share an estimate within 20 minutes, you can cancel free.'],
      ['Declining an estimate', 'Only the visit & inspection fee and convenience fee are charged.'],
      ['Refunds', 'Duplicate or failed online payments are refunded to the original method within 5–7 working days. Disputes on work quality are reviewed within 48 hours.'],
      ['Memberships', 'RSA plans can be cancelled for a full refund within 7 days if no benefit has been used.'],
    ],
  },
  'partner-agreement': {
    title: 'Partner Agreement',
    sections: [
      ['Verification', 'Partners must submit valid Aadhaar and driving licence. Police verification is required for night jobs (10 PM – 6 AM) and the verified badge.'],
      ['Standard rates', 'Quotes linked to the rate card should stay within the standard maximum. Higher quotes are shown to the customer as “above standard”. Parts above ₹500 need a shop bill photo.'],
      ['In-app payments', 'All jobs must be billed through the app. Asking customers for off-app payment or sharing personal UPI/phone to bypass the platform leads to suspension.'],
      ['Commission & wallet', 'RoadMitra charges a commission on visit + estimate. Online payments are credited to your wallet after commission; for cash jobs the commission is debited. If dues exceed ₹500, new jobs pause until you top up.'],
      ['Conduct', 'Arrive in a reasonable time, verify the customer OTP, be respectful. Customers can raise SOS at any time; our safety team may contact you.'],
      ['Cancellations', 'If you release an accepted job, it goes back to nearby partners. Frequent releases reduce your ranking. Late customer cancellations pay you a cancellation fee.'],
    ],
  },
};

export default function LegalPage() {
  const { slug } = useParams();
  const doc = DOCS[slug];

  return (
    <div className="rm-legal-page">
      <PublicHeader />
      <main className="rm-container rm-legal">
        {doc ? (
          <>
            <Seo title={doc.title} description={`${doc.title} for RoadMitra customers and partners.`} path={`/legal/${slug}`} />
            <aside className="rm-legal__nav">
              {Object.entries(DOCS).map(([k, d]) => (
                <NavLink key={k} to={`/legal/${k}`}>
                  {d.title}
                </NavLink>
              ))}
            </aside>
            <article className="rm-legal__doc">
              <h1>{doc.title}</h1>
              <p className="rm-muted">Last updated: {UPDATED}</p>
              {doc.sections.map(([h, t], i) => (
                <section key={h}>
                  <h2>
                    {i + 1}. {h}
                  </h2>
                  <p>{t}</p>
                </section>
              ))}
              <p className="rm-muted">
                Questions? Write to <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
              </p>
            </article>
          </>
        ) : (
          <Result status="404" title="Document not found" extra={<Link to="/legal/terms">View Terms of Service</Link>} />
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
