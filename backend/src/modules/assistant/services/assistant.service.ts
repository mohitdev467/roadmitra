import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BookingStatus, Role, VehicleType } from '../../../common/enums';
import { Booking } from '../../bookings/entities/booking.entity';
import { ServiceItem } from '../../catalog/entities/service-item.entity';
import { MembershipPlan } from '../../memberships/entities/membership-plan.entity';
import { PricingConfig } from '../../pricing/entities/pricing-config.entity';
import { ChatTurnDto } from '../dto/assistant.dto';

export interface AssistantActor {
  id: string;
  role: Role;
  name?: string;
}

export interface AssistantReply {
  reply: string;
  mode: 'ollama' | 'smart';
  model?: string;
  suggestions: string[];
}

type Lang = 'hi' | 'hn' | 'en';

interface AssistantContext {
  pricing: PricingConfig[];
  services: ServiceItem[];
  plans: MembershipPlan[];
  activeBooking: Booking | null;
  actor?: AssistantActor;
}

const LANG_RULE: Record<Lang, string> = {
  hi: 'The user wrote in Hindi. Reply in simple Hinglish (Hindi words written in Roman/English letters, e.g. "Aapki bike ka chain dheela ho sakta hai"). Do NOT use Devanagari script.',
  hn: 'The user wrote in Hinglish (Hindi in Roman letters). Reply in Hinglish using Roman letters only — do NOT use Devanagari script.',
  en: 'The user wrote in English. Reply in English.',
};

const ACTIVE_STATUSES = [
  BookingStatus.SEARCHING,
  BookingStatus.ACCEPTED,
  BookingStatus.ARRIVED,
  BookingStatus.QUOTED,
  BookingStatus.IN_PROGRESS,
  BookingStatus.COMPLETED,
];

const STATUS_LABEL: Record<string, string> = {
  SEARCHING: 'Finding a nearby mechanic',
  ACCEPTED: 'Mechanic is on the way',
  ARRIVED: 'Mechanic has arrived (OTP verified)',
  QUOTED: 'Estimate shared — waiting for approval',
  IN_PROGRESS: 'Repair in progress',
  COMPLETED: 'Work completed — payment pending',
  PAID: 'Paid & completed',
  CANCELLED: 'Cancelled',
};

@Injectable()
export class AssistantService {
  private readonly logger = new Logger(AssistantService.name);

  constructor(
    private readonly config: ConfigService,
    @InjectRepository(PricingConfig) private readonly pricingRepo: Repository<PricingConfig>,
    @InjectRepository(ServiceItem) private readonly serviceRepo: Repository<ServiceItem>,
    @InjectRepository(MembershipPlan) private readonly planRepo: Repository<MembershipPlan>,
    @InjectRepository(Booking) private readonly bookingRepo: Repository<Booking>,
  ) {}

  private get ollamaUrl() {
    return (this.config.get<string>('OLLAMA_URL') || process.env.OLLAMA_URL || 'http://localhost:11434').replace(/\/$/, '');
  }

  private get ollamaModel() {
    return this.config.get<string>('OLLAMA_MODEL') || process.env.OLLAMA_MODEL || 'qwen2.5:7b';
  }

  async status() {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 1500);
      const res = await fetch(`${this.ollamaUrl}/api/tags`, { signal: ctrl.signal });
      clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as { models?: Array<{ name: string }> };
        const models = (data.models ?? []).map((m) => m.name);
        return { ollamaOnline: true, model: this.ollamaModel, installedModels: models };
      }
    } catch {
      // Ollama not running — smart fallback will handle requests
    }
    return { ollamaOnline: false, model: this.ollamaModel, installedModels: [] };
  }

  async chat(message: string, history: ChatTurnDto[] = [], actor?: AssistantActor): Promise<AssistantReply> {
    const [pricing, services, plans, activeBooking] = await Promise.all([
      this.pricingRepo.find({ order: { vehicleType: 'ASC' } }),
      this.serviceRepo.find({ where: { isActive: true }, take: 25 }),
      this.planRepo.find({ where: { isActive: true }, order: { price: 'ASC' } }),
      actor ? this.findLatestBooking(actor) : Promise.resolve(null),
    ]);

    const suggestions = this.buildSuggestions(actor);

    const ctx: AssistantContext = { pricing, services, plans, activeBooking, actor };

    const known = this.answerKnown(message, ctx);
    if (known) return { reply: known, mode: 'smart', suggestions };

    const ai = await this.askOllama(message, history, ctx);
    if (ai) return { reply: ai, mode: 'ollama', model: this.ollamaModel, suggestions };

    return { reply: this.fallbackReply(message), mode: 'smart', suggestions };
  }

  private async findLatestBooking(actor: AssistantActor): Promise<Booking | null> {
    const where =
      actor.role === Role.MECHANIC
        ? { mechanicId: actor.id }
        : actor.role === Role.CUSTOMER
          ? { customerId: actor.id }
          : null;
    if (!where) return null;
    return this.bookingRepo.findOne({ where, order: { createdAt: 'DESC' } });
  }

  private buildSuggestions(actor?: AssistantActor): string[] {
    if (actor?.role === Role.MECHANIC) {
      return [
        'Commission kyun katta hai?',
        'Wallet dues limit kitni hai?',
        'Meri active job status?',
        'Cash job kaise settle hota hai?',
      ];
    }
    if (actor?.role === Role.CUSTOMER) {
      return [
        'Meri booking kahan tak pahunchi?',
        'Car puncture ka price kitna hai?',
        'Convenience fee kyun lagti hai?',
        'RSA membership ke fayde kya hain?',
      ];
    }
    return [
      'Bike aur Car visit fee kitni hai?',
      'Convenience fee kyun lagti hai?',
      'Gaadi start nahi ho rahi, kya book karu?',
      'RSA membership plans kya hain?',
    ];
  }

  private detectVehicle(text: string): VehicleType | null {
    const q = text.toLowerCase();
    if (/\b(car|cars|sedan|suv|hatchback)\b|कार/.test(q)) return VehicleType.CAR;
    if (/\b(bike|bikes|scooty|scooter|motorcycle|activa|splendor)\b|बाइक|स्कूटी|स्कूटर/.test(q)) return VehicleType.BIKE;
    if (/\b(auto|rickshaw|e-rickshaw)\b|ऑटो|रिक्शा/.test(q)) return VehicleType.AUTO;
    if (/\b(truck|tempo|lorry|bus)\b|ट्रक|टेम्पो/.test(q)) return VehicleType.TRUCK;
    return null;
  }

  private buildSystemPrompt(
    message: string,
    ctx: {
      pricing: PricingConfig[];
      services: ServiceItem[];
      plans: MembershipPlan[];
      activeBooking: Booking | null;
      actor?: AssistantActor;
    },
  ): string {
    const isPartner = ctx.actor?.role === Role.MECHANIC || ctx.actor?.role === Role.GARAGE_OWNER || ctx.actor?.role === Role.SUPER_ADMIN;
    const pricingLines = ctx.pricing
      .map(
        (p) =>
          `- ${p.vehicleType}: Visit & inspection ₹${p.visitFee} (first ${p.freeKm} km included, then ₹${p.perKmCharge}/km) + Convenience fee ₹${p.platformFee}. Night (10PM-6AM) +${p.nightSurchargePercent}% on visit. Late cancel ₹${p.cancellationFee}.` +
          (isPartner ? ` Partner commission ${p.commissionPercent}%.` : ''),
      )
      .join('\n');

    const asked = this.detectVehicle(message);
    const askedCfg = asked ? ctx.pricing.find((p) => p.vehicleType === asked) : null;
    const focusLine = askedCfg
      ? `\nTHE USER IS ASKING ABOUT A ${asked}. Use ONLY the ${asked} row: Visit ₹${askedCfg.visitFee} + Convenience fee ₹${askedCfg.platformFee} = ₹${Number(askedCfg.visitFee) + Number(askedCfg.platformFee)} before repair. Repair/parts are extra and charged only after the customer approves the mechanic's digital estimate in the app.\n`
      : '';

    const planLines = ctx.plans
      .map((p) => `- ${p.name} (${p.vehicleType}): ₹${p.price}/year — ${p.freeVisits} free emergency visits (no visit/convenience fee), ${p.serviceDiscountPercent}% off doorstep services`)
      .join('\n');

    const serviceLines = ctx.services
      .slice(0, 12)
      .map((s) => `- ${s.name} (${s.vehicleType}): base ₹${s.basePrice}`)
      .join('\n');

    const bookingLine = ctx.activeBooking
      ? `User's latest booking: #${ctx.activeBooking.code}, status: ${STATUS_LABEL[ctx.activeBooking.status] || ctx.activeBooking.status}, vehicle: ${ctx.activeBooking.vehicleType}, issue: "${ctx.activeBooking.issueDescription}".`
      : 'User has no recent booking.';

    return `${LANG_RULE[this.detectLang(message)]}

You are RoadMitra AI Assistant — a helpful, concise support & roadside-help assistant for RoadMitra (India's 24x7 roadside mechanic & doorstep vehicle service platform).

RULES:
- Keep answers short, friendly, and clear (max 4-5 lines or short bullet points).
- Use ONLY the live RoadMitra data below for prices and policies. Never invent fake prices.
- Never share personal phone numbers or suggest paying outside the app. Always remind users to pay inside the app (or cash confirmed in-app).
- Explain clearly: Convenience fee goes to the platform (verified mechanic matching, live tracking, OTP safety, standard-rate price protection, 24x7 support/SOS — FREE for RSA members), NOT to the mechanic.
- For mechanics: Commission covers ready customers, payment guarantee, visit-fee protection even if estimate is declined, and platform-funded RSA waivers. Cash job commission is debited from wallet; dues > ₹500 pause new jobs.
- If a user describes a vehicle problem: give 2-3 likely causes and one quick safety tip in plain words. Then suggest booking help in the app. Only name a service from POPULAR SERVICES if it clearly matches the problem; otherwise say "Emergency help → describe the problem" so a verified mechanic can inspect it. Never recommend an unrelated service.
- Never guess repair costs. Say the mechanic will share a digital estimate in the app that the customer approves first.
- Never mention partner commission percentages to customers or guests.
- Pick the pricing row that matches the user's vehicle. Never mix rows of different vehicles.
${focusLine}
LIVE PRICING (per vehicle type):
${pricingLines}

RSA MEMBERSHIPS:
${planLines}

POPULAR SERVICES:
${serviceLines}

CURRENT USER CONTEXT:
Role: ${ctx.actor?.role || 'GUEST'}
${bookingLine}`;
  }

  private async askOllama(
    message: string,
    history: ChatTurnDto[],
    ctx: {
      pricing: PricingConfig[];
      services: ServiceItem[];
      plans: MembershipPlan[];
      activeBooking: Booking | null;
      actor?: AssistantActor;
    },
  ): Promise<string | null> {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 45_000);
      const lang = this.detectLang(message);
      const messages = [
        { role: 'system', content: this.buildSystemPrompt(message, ctx) },
        ...history.slice(-6).map((h) => ({ role: h.role, content: h.content })),
        { role: 'user', content: lang === 'hi' ? `${message}\n\n(Answer in Hinglish using only Roman/English letters.)` : message },
      ];

      const res = await fetch(`${this.ollamaUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.ollamaModel,
          messages,
          stream: false,
          keep_alive: '30m',
          options: { temperature: 0.3, num_predict: 300, repeat_penalty: 1.25 },
        }),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!res.ok) return null;
      const data = (await res.json()) as { message?: { content?: string } };
      const text = data.message?.content?.trim();
      if (!text || this.looksBroken(text)) return null;
      // Local models write unreliable Devanagari; the deterministic Hindi reply is safer than garbled text.
      if (/[\u0900-\u097F]/.test(text)) return null;
      return text;
    } catch (err) {
      this.logger.debug(`Ollama unavailable (${err instanceof Error ? err.message : 'error'}), using smart fallback`);
      return null;
    }
  }

  private detectLang(text: string): Lang {
    if (/[\u0900-\u097F]/.test(text)) return 'hi';
    if (/\b(kya|kitna|kitni|kitne|kyun|kyu|kaise|kese|meri|mera|mujhe|gaadi|gadi|nahi|nhi|hai|he|hain|paisa|pese|paise|chahiye|chahia|batao|bataiye|bhai|kab|kahan|kaha|pahunch|lagega|lagti|lagta|karu|karun|karna|ho rahi|kar)\b/i.test(text)) return 'hn';
    return 'en';
  }

  /** Deterministic answers from live data for questions where a wrong number would hurt trust. */
  private answerKnown(raw: string, ctx: AssistantContext): string | null {
    const q = raw.toLowerCase();
    const lang = this.detectLang(raw);
    const t = (hi: string, hn: string, en: string) => (lang === 'hi' ? hi : lang === 'hn' ? hn : en);
    const cfg = (v: VehicleType) => ctx.pricing.find((p) => p.vehicleType === v);
    const vehicle = this.detectVehicle(raw);
    const isPartner = ctx.actor?.role === Role.MECHANIC || ctx.actor?.role === Role.GARAGE_OWNER;

    if (/status|kahan|kaha|pahunch|booking|order|track|active job|बुकिंग|कहाँ|कहां|स्टेटस|पहुँच|पहुंच/.test(q)) {
      const b = ctx.activeBooking;
      if (!ctx.actor) {
        return t(
          'बुकिंग का स्टेटस देखने के लिए पहले **लॉग इन** करें। लॉग इन के बाद मैं आपकी लेटेस्ट बुकिंग बता दूँगा।',
          'Booking status dekhne ke liye pehle **login** karein. Login ke baad main aapki latest booking ka status bata dunga.',
          'Please **sign in** to check your booking status — I can then show your latest booking.',
        );
      }
      if (b) {
        const st = STATUS_LABEL[b.status] || b.status;
        return t(
          `आपकी लेटेस्ट बुकिंग **#${b.code}** (${b.vehicleType}) का स्टेटस: **${st}**। लाइव मैप और चैट के लिए बुकिंग पेज खोलें।`,
          `Aapki latest booking **#${b.code}** (${b.vehicleType}) ka status: **${st}**. Live map aur chat ke liye booking page kholein.`,
          `Your latest booking **#${b.code}** (${b.vehicleType}) is: **${st}**. Open the booking page for live tracking and chat.`,
        );
      }
      return t(
        'अभी आपकी कोई बुकिंग नहीं है। इमरजेंसी हेल्प या डोरस्टेप सर्विस के लिए डैशबोर्ड पर जाएँ।',
        'Abhi aapki koi booking nahi hai. Emergency help ya doorstep service ke liye Dashboard par jaayein.',
        'You have no bookings yet. Go to your dashboard to request emergency help or schedule doorstep service.',
      );
    }

    if (/convenience|platform fee|extra fee|fee kyun|fee kyu|सुविधा शुल्क|कन्वीनियंस|प्लेटफॉर्म फीस/.test(q)) {
      const bike = cfg(VehicleType.BIKE)?.platformFee ?? 19;
      const car = cfg(VehicleType.CAR)?.platformFee ?? 39;
      return t(
        `कन्वीनियंस फीस (बाइक ₹${bike}, कार ₹${car}) मैकेनिक को **नहीं** जाती। इससे प्लेटफॉर्म आपको वेरिफाइड मैकेनिक (10–20 मिनट में), लाइव ट्रैकिंग, OTP सेफ्टी, सही रेट की गारंटी, डिजिटल बिल और 24×7 SOS सपोर्ट देता है। **RSA मेंबरशिप** में ये फीस बिल्कुल फ्री है।`,
        `Convenience fee (Bike ₹${bike}, Car ₹${car}) mechanic ko **nahi** jaati. Isse platform aapko verified mechanic (10–20 min me), live tracking, OTP safety, standard-rate price check, digital bill aur 24×7 SOS support deta hai. **RSA Membership** me ye fee bilkul FREE hai.`,
        `The convenience fee (Bike ₹${bike}, Car ₹${car}) goes to the platform, **not** the mechanic. It pays for verified partner matching (10–20 min), live tracking, OTP arrival safety, standard-rate price protection, digital bills and 24×7 SOS support. It is **FREE** with RSA Membership.`,
      );
    }

    if (/commission|wallet|dues|katta|katega|platform share|कमीशन|वॉलेट|बकाया/.test(q)) {
      const pct = ctx.pricing.map((p) => `${p.vehicleType} ${p.commissionPercent}%`).join(', ');
      if (!isPartner) {
        return t(
          'मैकेनिक की कमाई और प्लेटफॉर्म शेयर पार्टनर ऐप में दिखते हैं। ग्राहक के लिए बिल में सिर्फ विज़िट फीस, अप्रूव किया हुआ एस्टिमेट और कन्वीनियंस फीस होती है।',
          'Mechanic ki earning aur platform share partner app me dikhte hain. Customer ke bill me sirf visit fee, approved estimate aur convenience fee hoti hai.',
          'Partner earnings and platform share are shown in the partner app. As a customer you only pay the visit fee, the estimate you approve, and the convenience fee.',
        );
      }
      return t(
        `प्लेटफॉर्म कमीशन (${pct}) सिर्फ विज़िट + अप्रूव्ड रिपेयर पर लगता है। बदले में आपको तैयार ग्राहक, पेमेंट गारंटी, एस्टिमेट मना होने पर भी विज़िट फीस और ज़ीरो मार्केटिंग खर्च मिलता है। ऑनलाइन कमाई वॉलेट में जुड़ती है; कैश जॉब का शेयर वॉलेट से कटता है। ₹500 से ज़्यादा बकाया पर नए जॉब रुक जाते हैं।`,
        `Platform commission (${pct}) sirf visit + approved repair par lagta hai. Badle me aapko ready customer, payment guarantee, estimate decline hone par bhi visit fee aur zero marketing kharcha milta hai. Online earning wallet me credit hoti hai; cash job ka share wallet se katta hai. ₹500 se zyada dues par naye jobs pause ho jaate hain.`,
        `Platform commission (${pct}) applies only to visit + approved repair. In return you get ready customers, guaranteed payouts, visit-fee protection when a quote is declined, and zero marketing cost. Online earnings credit your wallet; cash-job commission is debited. New jobs pause when dues exceed ₹500.`,
      );
    }

    if (/member|rsa|subscription|free visit|मेंबरशिप|सदस्यता/.test(q)) {
      const lines = ctx.plans
        .map((p) =>
          t(
            `• **${p.name}** (${p.vehicleType}): ₹${p.price}/साल — ${p.freeVisits} फ्री इमरजेंसी विज़िट + डोरस्टेप पर ${p.serviceDiscountPercent}% छूट`,
            `• **${p.name}** (${p.vehicleType}): ₹${p.price}/saal — ${p.freeVisits} free emergency visits + doorstep par ${p.serviceDiscountPercent}% off`,
            `• **${p.name}** (${p.vehicleType}): ₹${p.price}/year — ${p.freeVisits} free emergency visits + ${p.serviceDiscountPercent}% off doorstep services`,
          ),
        )
        .join('\n');
      return t(
        `RoadMitra RSA मेंबरशिप प्लान:\n${lines}\nइन विज़िट पर विज़िट फीस और कन्वीनियंस फीस दोनों फ्री हैं।`,
        `RoadMitra RSA Membership plans:\n${lines}\nIn visits par visit fee aur convenience fee dono FREE hain.`,
        `RoadMitra RSA Membership plans:\n${lines}\nThese visits have zero visit and convenience fee.`,
      );
    }

    if (/cancel|refund|कैंसिल|रद्द|रिफंड/.test(q)) {
      return t(
        'सर्च के दौरान या मैकेनिक के एक्सेप्ट करने के **2 मिनट तक** कैंसिल करना फ्री है। उसके बाद छोटी फीस लगती है जो मैकेनिक के आने-जाने का खर्च है। मैकेनिक पहुँचने के 20 मिनट तक एस्टिमेट न भेजे तो भी कैंसिल फ्री है।',
        'Searching ke dauran ya mechanic accept karne ke **2 minute tak** cancel FREE hai. Uske baad chhoti fee lagti hai jo mechanic ke travel ka kharcha hai. Mechanic pahunchne ke 20 min tak estimate na bheje toh bhi cancel FREE hai.',
        'Cancelling is FREE while searching and within **2 minutes** of acceptance. After that a small fee covers the mechanic’s travel. If no estimate arrives within 20 minutes of arrival, cancelling is free.',
      );
    }

    const fees = (v: VehicleType | null) => {
      const c = v ? cfg(v) : null;
      if (!c) return '';
      return t(
        ` ${v} के लिए विज़िट ₹${c.visitFee} + कन्वीनियंस फीस ₹${c.platformFee}।`,
        ` ${v} ke liye visit ₹${c.visitFee} + convenience fee ₹${c.platformFee}.`,
        ` For a ${v}: visit ₹${c.visitFee} + convenience fee ₹${c.platformFee}.`,
      );
    };

    if (/start nahi|start nhi|won'?t start|not starting|battery|jumpstart|dead|स्टार्ट नहीं|बैटरी/.test(q)) {
      return t(
        `गाड़ी स्टार्ट नहीं हो रही या बैटरी डाउन है तो **Emergency → Battery Jumpstart** बुक करें। वेरिफाइड मैकेनिक 10–20 मिनट में पहुँचकर पहले डिजिटल एस्टिमेट भेजेगा।${fees(vehicle)}`,
        `Gaadi start nahi ho rahi ya battery down hai toh **Emergency → Battery Jumpstart** book karein. Verified mechanic 10–20 min me pahunch kar pehle digital estimate bhejega.${fees(vehicle)}`,
        `If the vehicle won’t start or the battery is dead, book **Emergency → Battery Jumpstart**. A verified mechanic reaches in 10–20 min and sends a digital estimate first.${fees(vehicle)}`,
      );
    }

    if (/puncture|tyre|tire|hawa|flat|पंक्चर|टायर|हवा/.test(q)) {
      const v = vehicle;
      const body = v
        ? fees(v)
        : t(
            ` विज़िट फीस: बाइक ₹${cfg(VehicleType.BIKE)?.visitFee}, कार ₹${cfg(VehicleType.CAR)?.visitFee}।`,
            ` Visit fee: Bike ₹${cfg(VehicleType.BIKE)?.visitFee}, Car ₹${cfg(VehicleType.CAR)?.visitFee}.`,
            ` Visit fee: Bike ₹${cfg(VehicleType.BIKE)?.visitFee}, Car ₹${cfg(VehicleType.CAR)?.visitFee}.`,
          );
      return t(
        `टायर पंक्चर के लिए **Emergency → Tyre Puncture** बुक करें।${body} रिपेयर का चार्ज आपके ऐप में एस्टिमेट अप्रूव करने के बाद ही लगेगा।`,
        `Tyre puncture ke liye **Emergency → Tyre Puncture** book karein.${body} Repair ka charge app me estimate approve karne ke baad hi lagega.`,
        `Book **Emergency → Tyre Puncture**.${body} The repair is charged only after you approve the estimate in the app.`,
      );
    }

    if (/overheat|smoke|dhua|dhuan|garam|गरम|धुआ|ओवरहीट/.test(q)) {
      return t(
        'गाड़ी सुरक्षित जगह साइड में रोकें, इंजन बंद करें और गरम रेडिएटर का ढक्कन **न खोलें**। ऐप में **Emergency → Engine Overheating** बुक करें, वेरिफाइड मैकेनिक तुरंत भेजा जाएगा।',
        'Gaadi safe jagah side me rokein, engine band karein aur garam radiator cap **mat kholein**. App me **Emergency → Engine Overheating** book karein, verified mechanic turant bheja jayega.',
        'Pull over safely, switch off the engine and do **not** open a hot radiator cap. Book **Emergency → Engine Overheating** and a verified mechanic will be dispatched.',
      );
    }

    if (/sos|safe|safety|night|raat|police|सेफ्टी|सुरक्षा|रात|पुलिस/.test(q)) {
      return t(
        'हर मैकेनिक का आधार और DL वेरिफाइड होता है। रात **10 PM – 6 AM** सिर्फ **पुलिस-वेरिफाइड** मैकेनिक भेजे जाते हैं। OTP से पहचान, लाइव ट्रिप शेयर, छुपे हुए फ़ोन नंबर और 1-टैप **SOS** बटन भी मिलता है।',
        'Har mechanic ka Aadhaar aur DL verified hota hai. Raat **10 PM – 6 AM** sirf **police-verified** mechanics bheje jaate hain. OTP verification, live trip share, masked phone numbers aur 1-tap **SOS** button bhi milta hai.',
        'Every mechanic is Aadhaar & DL verified, and from **10 PM – 6 AM** only **police-verified** partners are assigned. You also get OTP arrival check, live trip sharing, masked numbers and 1-tap **SOS**.',
      );
    }

    if (/zyada|jyada|overcharg|too much|extra (paise|pese|money)|cheat|upi|personal number|ज़्यादा|ज्यादा|धोखा/.test(q)) {
      return t(
        'चिंता न करें — हर आम काम का **स्टैंडर्ड रेट** तय है। एस्टिमेट उससे ज़्यादा हो तो ऐप में लाल निशान दिखता है। आप एस्टिमेट **मना** कर सकते हैं, तब सिर्फ विज़िट फीस लगेगी। ₹500 से ऊपर के पार्ट्स पर दुकान का बिल ज़रूरी है। मैकेनिक के पर्सनल UPI पर कभी पैसे न दें — चैट में रिपोर्ट करें या **SOS** दबाएँ।',
        'Tension mat lijiye — har common kaam ka **standard rate** fix hai. Estimate usse zyada ho toh app me red flag dikhta hai. Aap estimate **decline** kar sakte hain, tab sirf visit fee lagegi. ₹500 se upar ke parts par shop bill zaroori hai. Mechanic ke personal UPI par kabhi paise na dein — chat me report karein ya **SOS** dabayein.',
        'Don’t worry — every common job has a **standard rate**. If an estimate is above it, the app flags it in red. You can **decline** the estimate and pay only the visit fee. Parts above ₹500 need a shop bill photo. Never pay a mechanic’s personal UPI — report it in chat or press **SOS**.',
      );
    }

    if (/price|rate|charge|cost|kitna|kitni|kitne|fee|paisa|pese|paise|kharcha|कितना|कितनी|फीस|रेट|चार्ज|खर्च|दाम/.test(q)) {
      if (vehicle) {
        const c = cfg(vehicle)!;
        return t(
          `**${vehicle}** के लिए: विज़िट और जाँच ₹${c.visitFee} (पहले ${c.freeKm} km शामिल, फिर ₹${c.perKmCharge}/km) + कन्वीनियंस फीस ₹${c.platformFee}। रिपेयर/पार्ट्स का चार्ज आपके एस्टिमेट अप्रूव करने के बाद ही लगेगा।`,
          `**${vehicle}** ke liye: Visit & inspection ₹${c.visitFee} (pehle ${c.freeKm} km included, phir ₹${c.perKmCharge}/km) + Convenience fee ₹${c.platformFee}. Repair/parts ka charge estimate approve karne ke baad hi lagega.`,
          `For a **${vehicle}**: visit & inspection ₹${c.visitFee} (first ${c.freeKm} km included, then ₹${c.perKmCharge}/km) + convenience fee ₹${c.platformFee}. Repairs and parts are charged only after you approve the estimate.`,
        );
      }
      const lines = ctx.pricing
        .map((p) =>
          t(
            `• **${p.vehicleType}**: विज़िट ₹${p.visitFee} + फीस ₹${p.platformFee}`,
            `• **${p.vehicleType}**: Visit ₹${p.visitFee} + Convenience ₹${p.platformFee}`,
            `• **${p.vehicleType}**: Visit ₹${p.visitFee} + Convenience ₹${p.platformFee}`,
          ),
        )
        .join('\n');
      return t(
        `RoadMitra के लाइव रेट:\n${lines}\nरिपेयर/पार्ट्स का चार्ज एस्टिमेट अप्रूव करने के बाद ही लगता है।`,
        `RoadMitra ke live rates:\n${lines}\nRepair/parts ka charge estimate approve karne ke baad hi lagta hai.`,
        `Live RoadMitra rates:\n${lines}\nRepairs and parts are billed only after you approve the estimate.`,
      );
    }

    return null;
  }

  /** Small models sometimes loop on one word; never show that to a user. */
  private looksBroken(text: string): boolean {
    if (/[\u0400-\u04FF]/.test(text)) return true;
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length < 12) return false;
    const counts = new Map<string, number>();
    for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
    const top = Math.max(...counts.values());
    return top / words.length > 0.3 || /(\S+)(\s+\1){5,}/.test(text);
  }

  private fallbackReply(raw: string): string {
    const lang = this.detectLang(raw);
    const greetingOnly = /^\s*(hi|hello|hey|namaste|namaskar|नमस्ते|नमस्कार|हेलो)\b/i.test(raw) && raw.trim().split(/\s+/).length <= 3;
    if (greetingOnly) {
      if (lang === 'hi') return 'नमस्ते! मैं **RoadMitra असिस्टेंट** हूँ। रेट, बुकिंग स्टेटस, कन्वीनियंस फीस, RSA मेंबरशिप या गाड़ी की किसी भी परेशानी के बारे में पूछिए।';
      if (lang === 'hn') return 'Namaste! Main **RoadMitra Assistant** hoon. Rates, booking status, convenience fee, RSA membership ya gaadi ki kisi bhi problem ke baare me poochiye.';
      return 'Hi! I’m the **RoadMitra Assistant**. Ask me about rates, your booking status, the convenience fee, RSA membership or any breakdown issue.';
    }
    if (lang === 'hi') return 'इस परेशानी को मौके पर जाँचना सबसे सही रहेगा। ऐप में **Emergency help** चुनें और समस्या लिखें — वेरिफाइड मैकेनिक 10–20 मिनट में पहुँचकर पहले डिजिटल एस्टिमेट भेजेगा, आप अप्रूव करेंगे तभी काम होगा।';
    if (lang === 'hn') return 'Is problem ko mauke par check karna sabse sahi rahega. App me **Emergency help** chunein aur problem likhein — verified mechanic 10–20 min me pahunch kar pehle digital estimate bhejega, aap approve karenge tabhi kaam hoga.';
    return 'This is best checked on the spot. Choose **Emergency help** in the app and describe the problem — a verified mechanic reaches in 10–20 min and sends a digital estimate you approve before any work starts.';
  }
}
