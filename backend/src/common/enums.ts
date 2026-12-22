export enum Role {
  SUPER_ADMIN = 'SUPER_ADMIN',
  GARAGE_OWNER = 'GARAGE_OWNER',
  MECHANIC = 'MECHANIC',
  CUSTOMER = 'CUSTOMER',
}

export enum VehicleType {
  BIKE = 'BIKE',
  CAR = 'CAR',
  AUTO = 'AUTO',
  TRUCK = 'TRUCK',
}

/**
 * Booking lifecycle:
 * SEARCHING -> ACCEPTED -> ARRIVED (OTP verified) -> QUOTED -> IN_PROGRESS -> COMPLETED -> PAID
 * CANCELLED is possible until work starts.
 */
export enum BookingStatus {
  SEARCHING = 'SEARCHING',
  ACCEPTED = 'ACCEPTED',
  ARRIVED = 'ARRIVED',
  QUOTED = 'QUOTED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  PAID = 'PAID',
  CANCELLED = 'CANCELLED',
}

/** Mechanic is assigned and the job is in progress */
export const ACTIVE_STATUSES = [
  BookingStatus.ACCEPTED,
  BookingStatus.ARRIVED,
  BookingStatus.QUOTED,
  BookingStatus.IN_PROGRESS,
];

export enum KycStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum PaymentMethod {
  ONLINE = 'ONLINE',
  CASH = 'CASH',
}

export enum PaymentStatus {
  CREATED = 'CREATED',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
}

/** EMERGENCY = breakdown help right now, DOORSTEP = scheduled service at home/office */
export enum BookingType {
  EMERGENCY = 'EMERGENCY',
  DOORSTEP = 'DOORSTEP',
}

export enum ServiceCategory {
  EMERGENCY = 'EMERGENCY',
  DOORSTEP = 'DOORSTEP',
}

export enum QuoteItemKind {
  LABOUR = 'LABOUR',
  PART = 'PART',
}

export enum PaymentPurpose {
  BOOKING = 'BOOKING',
  MEMBERSHIP = 'MEMBERSHIP',
  WALLET_TOPUP = 'WALLET_TOPUP',
}

export enum WalletOwnerType {
  MECHANIC = 'MECHANIC',
  GARAGE = 'GARAGE',
}

export enum WalletTxnType {
  CREDIT = 'CREDIT',
  DEBIT = 'DEBIT',
}

export enum MembershipStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
}

export enum SosStatus {
  OPEN = 'OPEN',
  RESOLVED = 'RESOLVED',
}

export enum LeadStatus {
  NEW = 'NEW',
  CONTACTED = 'CONTACTED',
  CLOSED = 'CLOSED',
}
