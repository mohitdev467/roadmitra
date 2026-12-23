export default () => ({
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '4000', 10),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173').split(',').map((o) => o.trim()),
  db: {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    name: process.env.DB_NAME,
    ssl: process.env.DB_SSL === 'true',
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    accessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    refreshExpiresDays: parseInt(process.env.JWT_REFRESH_EXPIRES_DAYS || '7', 10),
  },
  cookie: {
    sameSite: (process.env.COOKIE_SAMESITE || 'lax') as 'lax' | 'strict' | 'none',
    secure: process.env.COOKIE_SECURE === 'true',
  },
  apiPublicUrl: process.env.API_PUBLIC_URL || '',
  dispatch: {
    radiusKm: parseFloat(process.env.DISPATCH_RADIUS_KM || '5'),
    maxRadiusKm: parseFloat(process.env.DISPATCH_MAX_RADIUS_KM || '20'),
    highwayMaxRadiusKm: parseFloat(process.env.DISPATCH_HIGHWAY_MAX_RADIUS_KM || '50'),
    doorstepRadiusKm: parseFloat(process.env.DOORSTEP_RADIUS_KM || '15'),
    firstWaveSize: parseInt(process.env.DISPATCH_FIRST_WAVE || '5', 10),
    waveSeconds: parseInt(process.env.DISPATCH_WAVE_SECONDS || '30', 10),
    searchTimeoutMinutes: parseInt(process.env.SEARCH_TIMEOUT_MINUTES || '12', 10),
  },
  policy: {
    partnerDuesLimit: parseFloat(process.env.PARTNER_DUES_LIMIT || '500'),
    freeCancelMinutes: parseInt(process.env.FREE_CANCEL_MINUTES || '2', 10),
    maxCancellationsPerDay: parseInt(process.env.MAX_CANCELLATIONS_PER_DAY || '3', 10),
    partBillRequiredAbove: parseFloat(process.env.PART_BILL_REQUIRED_ABOVE || '500'),
  },
  smtp: {
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM || 'RoadMitra <no-reply@roadmitra.in>',
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID,
    keySecret: process.env.RAZORPAY_KEY_SECRET,
  },
  /** Lets a customer drive the mechanic side of a booking for demos. Never enabled in production. */
  demoMode: process.env.NODE_ENV !== 'production' && process.env.DEMO_MODE !== 'false',
});
