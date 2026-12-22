# RoadMitra – On-demand Roadside Mechanic Platform

Customer ki gaadi kharab ho jaaye toh paas ka verified mechanic live tracking ke saath bulao — Uber/Rapido jaisa flow, bike, car, auto aur truck ke liye.

| Layer | Tech |
| --- | --- |
| Frontend | React 18 + Vite + TypeScript, Redux Toolkit + RTK Query, Ant Design 5, React Router, Leaflet (OpenStreetMap), Socket.io client |
| Backend | NestJS 10 (modular monolith), TypeORM, PostgreSQL 15, Socket.io, JWT + rotating refresh cookie, Swagger |
| Payments / Mail | Razorpay (mock mode without keys), SMTP via Nodemailer (console mode without keys) |

---

## 1. Local setup (5 minute)

**Requirements:** Node 20+, PostgreSQL 15 (ya Docker).

```bash
# 1) Database
docker compose up -d            # ya local Postgres me user/db "roadmitra" (password "roadmitra") banao

# 2) Backend
cd backend
cp .env.example .env            # JWT secrets badal do (openssl rand -hex 32)
npm install
npm run migration:run
npm run seed                    # demo data + accounts
npm run start:dev               # http://localhost:4000  (Swagger: /api/docs)

# 3) Frontend (naya terminal)
cd frontend
cp .env.example .env            # local me VITE_API_URL khaali rehne do (Vite proxy use hoga)
npm install
npm run dev                     # http://localhost:5173
```

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Super Admin | admin@roadmitra.in | Admin@12345 |
| Garage Owner | owner@roadmitra.in | Demo@12345 |
| Mechanic (independent) | mechanic@roadmitra.in | Demo@12345 |
| Mechanic (garage team) | amit@roadmitra.in / imran@roadmitra.in | Demo@12345 |
| Customer | customer@roadmitra.in | Demo@12345 |

Development me login page par one-click demo login buttons bhi milte hain.

---

## 2. Roles aur unka panel (single login, role-based UI)

| Role | Home | Kya kar sakta hai |
| --- | --- | --- |
| Customer | `/app` | Vehicle + location choose, nearby mechanics dekhna, booking, live tracking, OTP, estimate approve, payment, rating |
| Mechanic | `/mechanic` | Online/offline, nearby requests accept, navigation, OTP verify, estimate banana, job complete, cash collect, KYC profile |
| Garage Owner | `/owner` | Garages (map pin), team mechanics add/remove, incoming requests apne mechanic ko assign, live fleet, earnings |
| Super Admin | `/admin` | Dashboard + live fleet, users (block/unblock), mechanic KYC approve/reject, garage verify, service catalog, pricing & commission |

Har page par **Take a tour** (header ka `?` button) aur info-icon tooltips hain. Tour pehli baar khud khulta hai.

### Booking lifecycle

`SEARCHING → ACCEPTED → ARRIVED (OTP verify) → QUOTED → IN_PROGRESS → COMPLETED → PAID` (beech me `CANCELLED` possible)

### Pricing formula (Admin → Pricing se editable, vehicle-wise)

- Visit fee = base visit fee + (distance − free km) × per-km rate, raat 10 se subah 6 tak night surcharge %
- Customer total = visit fee + repair estimate + convenience (platform) fee
- Platform commission = commission % × (visit + repair) + convenience fee
- Partner earning = total − commission → online payment par partner wallet me credit, cash par commission wallet se debit. Garage ka mechanic ho toh garage wallet, warna mechanic wallet.

---

## 3. Architecture (microservice-ready)

```
backend/src
├── common/          enums, guards (JWT + Roles), decorators, geo utils, base entity
├── config/          typed env configuration
├── database/        data-source, migrations, seeds
└── modules/
    ├── auth/        register, login, refresh rotation, verify email, reset password
    ├── users/       user entity + admin user management
    ├── mechanics/   profile, KYC, online status, live location, nearby search (Haversine)
    ├── garages/     garages, team management, live fleet for owners
    ├── bookings/    dispatch + state machine (atomic status-guarded updates)
    ├── pricing/     vehicle-wise pricing config + estimate/settlement
    ├── catalog/     service catalog
    ├── payments/    Razorpay order/verify, cash, wallet settlement
    ├── realtime/    Socket.io gateway (rooms: user:<id>, role:<ROLE>, booking:<id>)
    ├── mail/        global mail service
    └── dashboard/   per-role stats
```

Har module apni entity, service, controller aur DTOs rakhta hai aur dusre modules se sirf exported service ke through baat karta hai. Isliye scale ke time inhe alag service banana seedha hai:

1. **Pehla split:** `realtime` (Socket.io + Redis adapter) aur `bookings/dispatch` — sabse zyada load yahin hota hai.
2. **Doosra:** `payments` (webhooks + ledger) aur `mail/notifications` (queue — BullMQ/SQS).
3. Modules ke beech events (`booking.created`, `booking.completed`) ko message broker (Redis Streams / RabbitMQ / Kafka) par le jao.

Frontend structure: `services/` (RTK Query API slices), `features/` (Redux slices), `layouts/` (role-based shell + menus), `pages/<role>/`, `components/` (shared UI), `routes/` (lazy-loaded, role-guarded).

---

## 4. Deployment (recommended)

| Part | Platform | Notes |
| --- | --- | --- |
| Frontend | **Vercel** | Root `frontend`, build `npm run build`, output `dist`. `vercel.json` SPA rewrites + security headers already hai. |
| Backend | **Render / Railway** (ya koi VPS) | WebSockets chahiye, isliye Vercel nahi. Root `backend`, build `npm install && npm run build`, start `npm run migration:run:prod && npm run start:prod`. |
| Database | **Neon / Supabase** (managed Postgres) | `DB_SSL=true` set karo. |

**Production env (backend):**

```
NODE_ENV=production
FRONTEND_URL=https://your-frontend.vercel.app
CORS_ORIGINS=https://your-frontend.vercel.app
COOKIE_SAMESITE=none        # frontend aur API alag domain par hain
COOKIE_SECURE=true
DB_SSL=true
```

**Production env (frontend, Vercel):** `VITE_API_URL=https://api.yourdomain.com`, `VITE_SITE_URL=https://yourdomain.com`.

Tip: API ko apne domain ke subdomain par rakho (`api.roadmitra.in`) — cookies zyada reliable rehti hain.

Production me migrations: `npm run build && npm run migration:run:prod` (start command me already included hai).

---

## 5. API keys kaise nikalni hain

Bina keys ke bhi app chalti hai (mail console me print hota hai, payment "demo mode" me hota hai). Live ke liye:

### Email (SMTP)
- **Gmail (testing ke liye):** Google Account → Security → 2-Step Verification ON → "App passwords" → app password banao.
  `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USER=yourgmail@gmail.com`, `SMTP_PASS=<16-char app password>`
- **Production (recommended):** [Brevo](https://www.brevo.com) (free 300 mails/day) → Settings → SMTP & API → SMTP key generate karo.
  `SMTP_HOST=smtp-relay.brevo.com`, `SMTP_PORT=587`, user/pass wahi se. Ya AWS SES / Zoho ZeptoMail.
- Apna domain verify karo (SPF/DKIM) taaki mail spam me na jaaye.

### Razorpay
1. [dashboard.razorpay.com](https://dashboard.razorpay.com) par signup.
2. Test mode ON → **Account & Settings → API Keys → Generate Key**.
3. `RAZORPAY_KEY_ID=rzp_test_...` aur `RAZORPAY_KEY_SECRET=...` backend `.env` me daalo.
4. Live mode ke liye KYC (PAN, bank account, business proof, website with policies) complete karo, phir live keys generate karo.
5. Mechanic/garage payouts ke liye baad me **Razorpay Route** activate karwana hoga.

### Maps
- Abhi **OpenStreetMap** (free, no key) use ho raha hai — map tiles + reverse geocoding (Nominatim).
- Scale par: Google Maps Platform (Cloud Console → APIs → Maps JavaScript, Places, Distance Matrix → API key, HTTP referrer restrict karo) ya **Mappls (MapmyIndia)** — India ke liye sasta aur accurate. Map component `frontend/src/components/MapView.tsx` me hai, sirf tile layer / geocode function badalna hoga.

### SMS OTP (future)
MSG91 / Twilio — DLT registration (TRAI) zaroori hai India me.

---

## 6. Security

- Passwords bcrypt (cost 12), access token 15 min, refresh token httpOnly cookie me (rotate hota hai, DB me sirf sha256 hash).
- Global rate limit, Helmet headers, strict DTO validation (unknown fields reject), role guard har endpoint par.
- Arrival OTP se customer verify karta hai ki sahi mechanic pahuncha.
- Razorpay payment signature HMAC se server par verify hota hai.

## 7. Known limitations / next steps

- Multiple backend instances ke liye Socket.io Redis adapter lagana hoga.
- Razorpay webhook (payment.captured) aur refunds abhi nahi hain — sirf client-side verify flow.
- Masked calling (Exotel/Knowlarity) nahi hai; abhi direct phone number dikhta hai accepted job par.
- Mechanic location har update par DB me jaati hai — scale par Redis GEO use karo.
- Push notifications (FCM) aur native mobile app (React Native) next phase.
