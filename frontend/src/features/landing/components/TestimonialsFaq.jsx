import { Avatar, Carousel, Collapse } from 'antd';
import { TbQuote, TbStarFilled } from 'react-icons/tb';
import Reveal, { SectionTitle } from './Reveal';

const REVIEWS = [
  { name: 'Ananya R.', city: 'Pune', text: 'Scooty punctured at 9 PM near FC Road. Mechanic reached in 12 minutes, showed the estimate in the app, done in 20. Felt completely safe.' },
  { name: 'Vikram S.', city: 'Bengaluru', text: 'Car battery died in the office parking. Jumpstart for a fair price and the bill came on my phone. No haggling at all.' },
  { name: 'Ramesh K.', city: 'Mechanic, Nagpur', text: 'Hindi voice alert tells me the distance. Even when the customer declines the repair, my visit fee is paid. Earning more every month.' },
  { name: 'Swift Logistics', city: 'Fleet partner, Delhi NCR', text: 'Our 120 delivery bikes get priority help. One GST invoice a month and full breakdown reports.' },
];

const FAQ = [
  { q: 'Convenience fee kyun hai? Ye mechanic ko milti hai kya?', a: 'Nahi — convenience fee (Bike ₹19, Car ₹39 jaisi chhoti flat fee) mechanic ko nahi jaati. Isse platform verified mechanic ko 10–20 minutes me bulata hai, live tracking, OTP safety, standard-rate price check, digital bill, 24×7 support aur SOS deta hai. RSA membership lene par ye fee bilkul FREE ho jaati hai.' },
  { q: 'Mechanic platform ko commission kyun deta hai?', a: 'Kyunki customer, job aur payment guarantee platform lata hai — bina platform ke mechanic ko customer dhundna, khada rehna aur marketing kharcha khud karna padta. Commission sirf visit + approved repair par hai (Bike/Auto 15%, Car 18%, Truck 12%). Online payment me earning auto wallet me credit hoti hai; cash job par commission wallet se debit hota hai, aur ₹500 se zyada dues par naye jobs pause ho jaate hain. Estimate decline ho tab bhi visit fee earning me judti hai, aur RSA waiver ka kharcha platform bear karta hai — mechanic ki earning kam nahi hoti.' },
  { q: 'How fast will a mechanic reach me?', a: 'Usually 10–20 minutes in cities. We ring the 5 nearest verified mechanics first and widen the search every 30 seconds up to 20 km.' },
  { q: 'What if the mechanic quotes too much?', a: 'Every common job has a standard max price. If a quote is above it, it’s flagged in red. You can ask in chat, decline and pay only the visit fee.' },
  { q: 'Can I cancel?', a: 'Free while searching and within 2 minutes of acceptance. After that a small fee compensates the mechanic’s travel. If the mechanic arrives but doesn’t send an estimate within 20 minutes, you can cancel free.' },
  { q: 'Is cash allowed?', a: 'Yes, but the mechanic confirms it in the app so you get a digital receipt. Never pay to a personal UPI ID — it isn’t covered by our guarantee.' },
  { q: 'What does RSA membership include?', a: 'Free emergency visits (no visit or convenience fee) and a discount on doorstep packages for a full year. Bike ₹299, Car ₹799.' },
  { q: 'Are mechanics verified?', a: 'Yes. Aadhaar and driving licence are checked for everyone. Police-verified partners get a badge and are the only ones assigned at night.' },
];

export default function TestimonialsFaq() {
  return (
    <section className="rm-section rm-section--tint">
      <div className="rm-container rm-tf">
        <div>
          <SectionTitle align="left" eyebrow="Loved across India" title="Real stories from the road" />
          <Reveal>
            <Carousel autoplay autoplaySpeed={5000} dots={{ className: 'rm-carousel-dots' }} className="rm-reviews">
              {REVIEWS.map((r) => (
                <div key={r.name}>
                  <figure className="rm-review">
                    <TbQuote className="rm-review__quote" />
                    <div className="rm-review__stars">
                      {Array.from({ length: 5 }, (_, i) => (
                        <TbStarFilled key={i} />
                      ))}
                    </div>
                    <blockquote>{r.text}</blockquote>
                    <figcaption>
                      <Avatar className="rm-avatar">{r.name[0]}</Avatar>
                      <div>
                        <strong>{r.name}</strong>
                        <span>{r.city}</span>
                      </div>
                    </figcaption>
                  </figure>
                </div>
              ))}
            </Carousel>
          </Reveal>
        </div>
        <div>
          <SectionTitle align="left" eyebrow="FAQ" title="Questions, answered" />
          <Reveal>
            <Collapse accordion bordered={false} className="rm-faq" expandIconPosition="end" items={FAQ.map((f, i) => ({ key: String(i), label: f.q, children: <p>{f.a}</p> }))} />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
