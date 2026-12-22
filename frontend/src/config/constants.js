export const APP_NAME = 'RoadMitra';
export const SUPPORT_PHONE = '1800-123-4567';
export const SUPPORT_EMAIL = 'support@roadmitra.in';
export const DEFAULT_CENTER = { lat: 18.5308, lng: 73.8475 };

export const ROLE_HOME = {
  SUPER_ADMIN: '/admin',
  GARAGE_OWNER: '/owner',
  MECHANIC: '/mechanic',
  CUSTOMER: '/app',
};

export const ROLE_LABEL = {
  SUPER_ADMIN: 'Super Admin',
  GARAGE_OWNER: 'Garage Owner',
  MECHANIC: 'Mechanic',
  CUSTOMER: 'Customer',
};

export const ROLE_COLOR = {
  SUPER_ADMIN: '#043300',
  GARAGE_OWNER: '#1D452B',
  MECHANIC: 'lime',
  CUSTOMER: 'green',
};

export const VEHICLES = [
  { value: 'BIKE', label: 'Bike / Scooter', short: 'Bike' },
  { value: 'CAR', label: 'Car', short: 'Car' },
  { value: 'AUTO', label: 'Auto Rickshaw', short: 'Auto' },
  { value: 'TRUCK', label: 'Truck / Tempo', short: 'Truck' },
];

export const VEHICLE_LABEL = Object.fromEntries(VEHICLES.map((v) => [v.value, v.label]));

export const BOOKING_TYPE_LABEL = { EMERGENCY: 'Emergency help', DOORSTEP: 'Doorstep service' };

export const STATUS_META = {
  SEARCHING: { label: 'Finding Mechanic', color: 'gold', hint: 'We are ringing verified mechanics near you and widening the search automatically.' },
  ACCEPTED: { label: 'Mechanic On The Way', color: 'blue', hint: 'Track the mechanic live. Share the OTP only when they reach you.' },
  ARRIVED: { label: 'Mechanic Arrived', color: 'cyan', hint: 'The mechanic is inspecting your vehicle and will share a digital estimate.' },
  QUOTED: { label: 'Estimate Shared', color: 'purple', hint: 'Review the estimate. Work starts only after you approve.' },
  IN_PROGRESS: { label: 'Repair In Progress', color: 'geekblue', hint: 'Work has started on your vehicle.' },
  COMPLETED: { label: 'Payment Pending', color: 'orange', hint: 'Work done. Please complete the payment.' },
  PAID: { label: 'Completed', color: 'green', hint: 'Thank you for choosing RoadMitra!' },
  CANCELLED: { label: 'Cancelled', color: 'default', hint: 'This request was cancelled.' },
};

export const STATUS_FLOW = ['SEARCHING', 'ACCEPTED', 'ARRIVED', 'QUOTED', 'IN_PROGRESS', 'COMPLETED', 'PAID'];
export const LIVE_STATUSES = ['ACCEPTED', 'ARRIVED', 'QUOTED', 'IN_PROGRESS'];

export const KYC_COLOR = { PENDING: 'gold', APPROVED: 'green', REJECTED: 'red' };

export const SERVICE_CATEGORIES = [
  { value: 'EMERGENCY', label: 'Emergency (on-spot)' },
  { value: 'DOORSTEP', label: 'Doorstep (scheduled)' },
];

export const SERVICE_ICON_KEYS = ['puncture', 'battery', 'oil', 'service', 'engine', 'tow', 'fuel', 'key', 'chain', 'wash', 'ac', 'brake', 'tool'];

export const SKILLS = ['Puncture', 'Engine', 'Electrical', 'Battery', 'Brakes', 'Clutch', 'Servicing', 'Tyres', 'AC', 'Diesel Engine', 'CNG Kit', 'Towing'];

export const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer@roadmitra.in', password: 'Demo@12345' },
  { label: 'Mechanic', email: 'mechanic@roadmitra.in', password: 'Demo@12345' },
  { label: 'Garage Owner', email: 'owner@roadmitra.in', password: 'Demo@12345' },
  { label: 'Super Admin', email: 'admin@roadmitra.in', password: 'Admin@12345' },
];
