import * as bcrypt from 'bcryptjs';
import dataSource from '../data-source';
import { KycStatus, Role, ServiceCategory, VehicleType } from '../../common/enums';
import { ServiceItem } from '../../modules/catalog/entities/service-item.entity';
import { Garage } from '../../modules/garages/entities/garage.entity';
import { MechanicProfile } from '../../modules/mechanics/entities/mechanic-profile.entity';
import { MembershipPlan } from '../../modules/memberships/entities/membership-plan.entity';
import { PricingConfig } from '../../modules/pricing/entities/pricing-config.entity';
import { User } from '../../modules/users/entities/user.entity';

const DEMO_PASSWORD = 'Demo@12345';
const { BIKE, CAR, AUTO, TRUCK } = VehicleType;
const { EMERGENCY, DOORSTEP } = ServiceCategory;

const PRICING: Partial<PricingConfig>[] = [
  { vehicleType: BIKE, visitFee: 99, freeKm: 3, perKmCharge: 8, nightSurchargePercent: 25, commissionPercent: 15, platformFee: 19, cancellationFee: 49 },
  { vehicleType: AUTO, visitFee: 129, freeKm: 3, perKmCharge: 10, nightSurchargePercent: 25, commissionPercent: 15, platformFee: 25, cancellationFee: 59 },
  { vehicleType: CAR, visitFee: 199, freeKm: 3, perKmCharge: 12, nightSurchargePercent: 25, commissionPercent: 18, platformFee: 39, cancellationFee: 79 },
  { vehicleType: TRUCK, visitFee: 349, freeKm: 5, perKmCharge: 18, nightSurchargePercent: 20, commissionPercent: 12, platformFee: 59, cancellationFee: 149 },
];

type Svc = Omit<Partial<ServiceItem>, 'inclusions'> & { inclusions?: string[] };
const svc = (vehicleType: VehicleType, category: ServiceCategory, name: string, basePrice: number, maxPrice: number, estimatedMinutes: number, icon: string, description: string, inclusions?: string[]): Svc => ({
  vehicleType,
  category,
  name,
  basePrice,
  maxPrice,
  estimatedMinutes,
  icon,
  description,
  inclusions,
});

const SERVICES: Svc[] = [
  // ---------- Bike
  svc(BIKE, EMERGENCY, 'Tyre Puncture Repair', 80, 150, 20, 'puncture', 'Tubeless / tube puncture fixed on the spot'),
  svc(BIKE, EMERGENCY, 'Bike Not Starting', 150, 300, 40, 'engine', 'Spark plug, carburettor, battery & wiring check'),
  svc(BIKE, EMERGENCY, 'Battery Jumpstart', 120, 200, 20, 'battery', 'Jumpstart a dead battery with booster pack'),
  svc(BIKE, EMERGENCY, 'Chain / Clutch Cable Fix', 120, 250, 30, 'chain', 'Chain tightening, clutch / brake cable replacement'),
  svc(BIKE, EMERGENCY, 'Fuel Delivery', 60, 100, 20, 'fuel', 'Up to 2 litres petrol delivered (fuel billed at pump rate)'),
  svc(BIKE, DOORSTEP, 'Doorstep General Service', 499, 499, 90, 'service', 'Complete service at your home or office', ['Engine oil change (labour)', 'Air filter cleaning', 'Chain cleaning & lube', 'Brake adjustment', '20-point check']),
  svc(BIKE, DOORSTEP, 'Engine Oil Change', 199, 199, 30, 'oil', 'Oil drained & refilled at your doorstep (oil billed separately)', ['Drain old oil', 'Oil filter check', 'Leak check']),
  svc(BIKE, DOORSTEP, 'Battery Check & Replacement', 149, 149, 30, 'battery', 'Battery health test; replacement fitted if needed (battery billed)', ['Voltage & load test', 'Terminal cleaning', 'Fitment of new battery']),
  // ---------- Car
  svc(CAR, EMERGENCY, 'Battery Jumpstart', 250, 400, 25, 'battery', 'Jumpstart a dead battery with booster cables'),
  svc(CAR, EMERGENCY, 'Flat Tyre / Stepney Change', 200, 350, 25, 'puncture', 'Puncture repair or spare wheel fitting'),
  svc(CAR, EMERGENCY, 'Engine Overheating Check', 400, 800, 60, 'engine', 'Coolant, radiator, fan & thermostat inspection'),
  svc(CAR, EMERGENCY, 'Key Locked Inside', 350, 600, 40, 'key', 'Safe door unlock without damage'),
  svc(CAR, EMERGENCY, 'Towing Assistance', 1200, 2500, 90, 'tow', 'Flatbed / tow to the nearest workshop (first 10 km)'),
  svc(CAR, DOORSTEP, 'Doorstep Car Service', 1499, 1499, 150, 'service', 'Periodic service at your parking spot', ['Engine oil & filter replacement (labour)', 'Air & AC filter cleaning', 'Coolant & brake fluid top-up', 'Battery health check', '30-point inspection']),
  svc(CAR, DOORSTEP, 'Engine Oil Change', 499, 499, 45, 'oil', 'Engine oil + filter change at your doorstep (oil billed separately)', ['Drain & refill', 'Oil filter replacement', 'Leak check']),
  svc(CAR, DOORSTEP, 'Battery Replacement', 299, 299, 30, 'battery', 'Old battery removed, new one fitted & tested (battery billed)', ['Load test', 'Fitment', 'Old battery buy-back']),
  svc(CAR, DOORSTEP, 'Tyre Puncture & Air Check', 249, 249, 30, 'puncture', 'All 4 tyres checked, puncture fixed, pressure set', ['Puncture repair (1 tyre)', 'Nitrogen / air top-up', 'Tread inspection']),
  svc(CAR, DOORSTEP, 'Car AC Check-up', 699, 699, 60, 'ac', 'AC performance check, vent cleaning & gas leak test', ['Cooling test', 'Vent & filter cleaning', 'Leak test']),
  // ---------- Auto
  svc(AUTO, EMERGENCY, 'Auto Breakdown Assistance', 200, 400, 40, 'engine', 'On-spot diagnosis for CNG / petrol autos'),
  svc(AUTO, EMERGENCY, 'Tyre Puncture Repair', 100, 180, 20, 'puncture', 'Quick puncture fix'),
  svc(AUTO, DOORSTEP, 'Auto General Service', 699, 699, 120, 'service', 'Complete service at your stand or home', ['Oil change (labour)', 'Clutch & brake adjustment', 'CNG kit check']),
  // ---------- Truck
  svc(TRUCK, EMERGENCY, 'Highway Breakdown Assistance', 800, 1500, 90, 'engine', 'Heavy vehicle diagnosis on highways'),
  svc(TRUCK, EMERGENCY, 'Truck Tyre Change', 600, 1000, 60, 'puncture', 'Heavy tyre removal and fitting'),
  svc(TRUCK, DOORSTEP, 'Fleet Preventive Maintenance', 2499, 2499, 180, 'service', 'Scheduled maintenance at your yard', ['Oil & filters (labour)', 'Brake & clutch check', 'Electrical check', 'Tyre rotation']),
];

const PLANS: Partial<MembershipPlan>[] = [
  { name: 'Bike RSA Shield', vehicleType: BIKE, price: 299, validityDays: 365, freeVisits: 3, serviceDiscountPercent: 10, isPopular: true, perks: ['3 free emergency visits / year', 'No visit or convenience fee on those visits', '10% off doorstep services', 'Priority mechanic matching'] },
  { name: 'Car RSA Plus', vehicleType: CAR, price: 799, validityDays: 365, freeVisits: 4, serviceDiscountPercent: 12, isPopular: true, perks: ['4 free emergency visits / year', 'Free battery jumpstart & tyre change visits', '12% off doorstep car service', 'Priority support line'] },
  { name: 'Auto Kamai Protect', vehicleType: AUTO, price: 399, validityDays: 365, freeVisits: 4, serviceDiscountPercent: 10, perks: ['4 free breakdown visits / year', '10% off doorstep service', 'Keep earning — faster help'] },
  { name: 'Truck Highway Guard', vehicleType: TRUCK, price: 1499, validityDays: 365, freeVisits: 5, serviceDiscountPercent: 8, perks: ['5 free highway breakdown visits', '8% off fleet maintenance', 'Dedicated fleet desk'] },
];

async function upsertUser(data: Partial<User> & { password: string }) {
  const repo = dataSource.getRepository(User);
  const existing = await repo.findOne({ where: { email: data.email } });
  if (existing) return existing;
  const { password, ...rest } = data;
  return repo.save(repo.create({ ...rest, passwordHash: await bcrypt.hash(password, 12), isEmailVerified: true }));
}

async function run() {
  await dataSource.initialize();
  console.log('Seeding RoadMitra...');

  await upsertUser({
    name: 'Super Admin',
    email: process.env.SEED_ADMIN_EMAIL || 'admin@roadmitra.in',
    password: process.env.SEED_ADMIN_PASSWORD || 'Admin@12345',
    role: Role.SUPER_ADMIN,
  });

  const pricingRepo = dataSource.getRepository(PricingConfig);
  for (const p of PRICING) {
    const existing = await pricingRepo.findOne({ where: { vehicleType: p.vehicleType } });
    await pricingRepo.save(pricingRepo.create({ ...existing, ...p }));
  }

  // Upsert by (vehicle, category, name) so re-running the seed refreshes the rate card.
  const serviceRepo = dataSource.getRepository(ServiceItem);
  for (const s of SERVICES) {
    const existing = await serviceRepo.findOne({ where: { vehicleType: s.vehicleType, name: s.name, category: s.category } });
    await serviceRepo.save(serviceRepo.create({ ...existing, ...s, isActive: true }));
  }

  const planRepo = dataSource.getRepository(MembershipPlan);
  for (const p of PLANS) {
    const existing = await planRepo.findOne({ where: { vehicleType: p.vehicleType, name: p.name } });
    await planRepo.save(planRepo.create({ ...existing, ...p, isActive: true }));
  }

  // ---------- Demo data (Pune, Shivajinagar area) ----------
  const base = { lat: 18.5308, lng: 73.8475 };

  const owner = await upsertUser({ name: 'Rajesh Patil', email: 'owner@roadmitra.in', phone: '9876500001', password: DEMO_PASSWORD, role: Role.GARAGE_OWNER });
  const garageRepo = dataSource.getRepository(Garage);
  let garage = await garageRepo.findOne({ where: { ownerId: owner.id } });
  if (!garage) {
    garage = await garageRepo.save(
      garageRepo.create({
        ownerId: owner.id,
        name: 'Patil Auto Care',
        description: 'Trusted two & four wheeler workshop since 2009',
        phone: '9876500001',
        address: 'FC Road, Shivajinagar, Pune',
        city: 'Pune',
        latitude: base.lat,
        longitude: base.lng,
        vehicleTypes: [BIKE, CAR],
        isVerified: true,
      }),
    );
  }

  const mechanics = [
    { name: 'Suresh Kumar', email: 'mechanic@roadmitra.in', phone: '9876500002', garageId: null, types: [BIKE, CAR, AUTO], d: [0.008, 0.006], skills: ['Puncture', 'Engine', 'Electrical'] },
    { name: 'Amit Jadhav', email: 'amit@roadmitra.in', phone: '9876500003', garageId: garage.id, types: [BIKE, CAR], d: [-0.01, 0.004], skills: ['Battery', 'Servicing'] },
    { name: 'Imran Shaikh', email: 'imran@roadmitra.in', phone: '9876500004', garageId: garage.id, types: [CAR, TRUCK], d: [0.004, -0.012], skills: ['Diesel Engine', 'Tyres'] },
  ];
  const profileRepo = dataSource.getRepository(MechanicProfile);
  for (const m of mechanics) {
    const user = await upsertUser({ name: m.name, email: m.email, phone: m.phone, password: DEMO_PASSWORD, role: Role.MECHANIC });
    const existing = await profileRepo.findOne({ where: { userId: user.id } });
    await profileRepo.save(
      profileRepo.create({
        ...existing,
        userId: user.id,
        garageId: m.garageId,
        vehicleTypes: m.types,
        skills: m.skills,
        experienceYears: existing?.experienceYears ?? 6,
        kycStatus: KycStatus.APPROVED,
        policeVerified: true,
        agreementAcceptedAt: existing?.agreementAcceptedAt ?? new Date(),
        aadhaarLast4: existing?.aadhaarLast4 ?? '4821',
        isOnline: true,
        isAvailable: existing?.isAvailable ?? true,
        latitude: base.lat + m.d[0],
        longitude: base.lng + m.d[1],
        lastLocationAt: new Date(),
        rating: existing?.rating ?? 4.6,
        ratingCount: existing?.ratingCount ?? 38,
        totalJobs: existing?.totalJobs ?? 120,
      }),
    );
  }

  await upsertUser({ name: 'Priya Sharma', email: 'customer@roadmitra.in', phone: '9876500005', password: DEMO_PASSWORD, role: Role.CUSTOMER });

  console.log('Seed complete.');
  console.log(`  Super Admin : ${process.env.SEED_ADMIN_EMAIL || 'admin@roadmitra.in'} / ${process.env.SEED_ADMIN_PASSWORD || 'Admin@12345'}`);
  console.log(`  Garage Owner: owner@roadmitra.in / ${DEMO_PASSWORD}`);
  console.log(`  Mechanic    : mechanic@roadmitra.in / ${DEMO_PASSWORD}`);
  console.log(`  Customer    : customer@roadmitra.in / ${DEMO_PASSWORD}`);
  await dataSource.destroy();
}

run().catch(async (err) => {
  console.error(err);
  process.exit(1);
});
