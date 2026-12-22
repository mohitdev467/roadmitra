import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { Role } from '../../../common/enums';

export interface OutboxMail {
  id: number;
  to: string;
  subject: string;
  html: string;
  links: string[];
  at: string;
}

const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const inr = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const BRAND = { primary: '#FF6B2C', ink: '#14213D', muted: '#5B6478', bg: '#FFF6F1', border: '#F1E4DB' };

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: nodemailer.Transporter | null;
  private readonly from: string;
  private readonly outbox: OutboxMail[] = [];
  private seq = 0;

  constructor(private readonly config: ConfigService) {
    const smtp = this.config.get('smtp');
    this.from = smtp.from;
    this.transporter = smtp.host
      ? nodemailer.createTransport({
          host: smtp.host,
          port: smtp.port,
          secure: smtp.port === 465,
          auth: { user: smtp.user, pass: smtp.pass },
        })
      : null;
  }

  get isConsoleMode() {
    return !this.transporter;
  }

  /** Last mails captured in console mode — lets you click verify/reset links locally without SMTP. */
  devOutbox() {
    return this.outbox;
  }

  async send(to: string, subject: string, html: string) {
    if (!this.transporter) {
      const links = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
      this.outbox.unshift({ id: ++this.seq, to, subject, html, links, at: new Date().toISOString() });
      this.outbox.splice(25);
      this.logger.log(`[MAIL:console] to=${to} subject="${subject}"${links.length ? `\n  → ${links.join('\n  → ')}` : ''}`);
      return;
    }
    try {
      await this.transporter.sendMail({ from: this.from, to, subject, html });
    } catch (err) {
      this.logger.error(`Failed to send mail to ${to}: ${(err as Error).message}`);
    }
  }

  private layout(opts: { preheader: string; title: string; body: string; cta?: { label: string; url: string }; footerNote?: string }) {
    const site = this.config.get<string>('frontendUrl');
    return `<!doctype html><html><body style="margin:0;background:${BRAND.bg};font-family:'Segoe UI',Arial,sans-serif">
<span style="display:none;max-height:0;overflow:hidden">${esc(opts.preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.bg};padding:32px 12px">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
    <tr><td style="padding:0 4px 16px">
      <span style="display:inline-block;background:${BRAND.primary};color:#fff;font-weight:800;border-radius:10px;padding:8px 12px;font-size:15px">RoadMitra</span>
    </td></tr>
    <tr><td style="background:#fff;border:1px solid ${BRAND.border};border-radius:18px;padding:32px">
      <h1 style="margin:0 0 12px;color:${BRAND.ink};font-size:22px;line-height:1.3">${opts.title}</h1>
      <div style="color:${BRAND.muted};font-size:15px;line-height:1.65">${opts.body}</div>
      ${
        opts.cta
          ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 8px"><tr><td style="border-radius:12px;background:${BRAND.primary}">
               <a href="${opts.cta.url}" style="display:inline-block;padding:14px 26px;color:#fff;font-weight:700;text-decoration:none;font-size:15px">${esc(opts.cta.label)}</a>
             </td></tr></table>
             <p style="color:#98A1B3;font-size:12px;line-height:1.5;margin:12px 0 0;word-break:break-all">Button not working? Copy this link:<br>${esc(opts.cta.url)}</p>`
          : ''
      }
      ${opts.footerNote ? `<p style="color:#98A1B3;font-size:12px;margin:20px 0 0">${opts.footerNote}</p>` : ''}
    </td></tr>
    <tr><td style="padding:18px 4px;color:#98A1B3;font-size:12px;line-height:1.6">
      RoadMitra · Verified roadside help & doorstep service across India<br>
      <a href="${site}/privacy" style="color:#98A1B3">Privacy</a> · <a href="${site}/terms" style="color:#98A1B3">Terms</a> · <a href="${site}/refund-policy" style="color:#98A1B3">Refunds</a>
    </td></tr>
  </table>
</td></tr></table></body></html>`;
  }

  sendVerifyEmail(to: string, name: string, url: string, role: Role) {
    const partner = role === Role.MECHANIC || role === Role.GARAGE_OWNER;
    return this.send(
      to,
      'Verify your email · RoadMitra',
      this.layout({
        preheader: 'One click to secure your RoadMitra account',
        title: `Welcome to RoadMitra, ${esc(name)}! 👋`,
        body: `Please confirm this is your email address. ${
          partner ? 'Verified partners get faster KYC approval and payout updates on this email.' : 'We send booking receipts and safety alerts here.'
        }`,
        cta: { label: 'Verify my email', url },
        footerNote: "Didn't create an account? You can safely ignore this email.",
      }),
    );
  }

  sendWelcome(to: string, name: string, role: Role, url: string) {
    const tips: Record<Role, string> = {
      [Role.CUSTOMER]: 'Book emergency help in 2 taps or schedule doorstep servicing, battery jumpstart and oil change at your convenience.',
      [Role.MECHANIC]: 'Upload your Aadhaar, licence and police verification from <b>Profile → KYC</b>. Once approved, go online and start earning.',
      [Role.GARAGE_OWNER]: 'Add your garage location and team from the owner panel, then assign nearby jobs to your mechanics.',
      [Role.SUPER_ADMIN]: 'You have full access to the admin panel.',
    };
    return this.send(
      to,
      'Your RoadMitra account is ready',
      this.layout({ preheader: 'Email verified successfully', title: `You're all set, ${esc(name)} ✅`, body: tips[role], cta: { label: 'Open RoadMitra', url } }),
    );
  }

  sendPasswordReset(to: string, name: string, url: string) {
    return this.send(
      to,
      'Reset your RoadMitra password',
      this.layout({
        preheader: 'Your password reset link (valid for 30 minutes)',
        title: `Hi ${esc(name)}, let's reset your password`,
        body: 'We received a request to reset your password. Click the button below and choose a new one. This link works once and expires in <b>30 minutes</b>.',
        cta: { label: 'Set a new password', url },
        footerNote: "If you didn't request this, ignore this email — your password stays unchanged.",
      }),
    );
  }

  sendPasswordChanged(to: string, name: string, resetUrl: string) {
    return this.send(
      to,
      'Your RoadMitra password was changed',
      this.layout({
        preheader: 'Security notice',
        title: `Password updated, ${esc(name)}`,
        body: `Your password was changed on ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST. For your security all other devices have been signed out.`,
        cta: { label: "This wasn't me — secure my account", url: resetUrl },
      }),
    );
  }

  sendMechanicInvite(to: string, name: string, garageName: string, tempPassword: string, loginUrl: string) {
    return this.send(
      to,
      `You have been added to ${garageName} on RoadMitra`,
      this.layout({
        preheader: `${garageName} added you as a mechanic`,
        title: `Hi ${esc(name)},`,
        body: `<b>${esc(garageName)}</b> has added you as a mechanic partner. Login with your email and temporary password <b style="color:${BRAND.ink}">${esc(tempPassword)}</b>, then change it from <b>Profile → Security</b>.`,
        cta: { label: 'Login to RoadMitra', url: loginUrl },
      }),
    );
  }

  sendBookingReceipt(
    to: string,
    name: string,
    b: { code: string; totalAmount: number; visitFee: number; quoteAmount: number; platformFee: number; previousDues: number; membershipDiscount: number; paymentMethod: string },
    url: string,
  ) {
    const row = (label: string, value: string, strong = false) =>
      `<tr><td style="padding:6px 0;color:${BRAND.muted}">${label}</td><td align="right" style="padding:6px 0;color:${BRAND.ink};${strong ? 'font-weight:800;font-size:17px' : ''}">${value}</td></tr>`;
    return this.send(
      to,
      `Receipt for booking ${b.code} · RoadMitra`,
      this.layout({
        preheader: `Paid ${inr(b.totalAmount)} via ${b.paymentMethod}`,
        title: `Thanks ${esc(name)}, payment received 🎉`,
        body: `<table role="presentation" width="100%" style="border-collapse:collapse;font-size:14px">
          ${row('Booking', esc(b.code))}
          ${row('Visit & inspection', inr(b.visitFee))}
          ${row('Repair / service', inr(b.quoteAmount))}
          ${row('Convenience fee', inr(b.platformFee))}
          ${b.previousDues ? row('Previous cancellation fee', inr(b.previousDues)) : ''}
          ${b.membershipDiscount ? row('Membership benefit', `− ${inr(b.membershipDiscount)}`) : ''}
          <tr><td colspan="2" style="border-top:1px dashed ${BRAND.border};padding-top:6px"></td></tr>
          ${row(`Total paid (${esc(b.paymentMethod)})`, inr(b.totalAmount), true)}
        </table>`,
        cta: { label: 'View booking & rate mechanic', url },
      }),
    );
  }

  sendMembershipActivated(to: string, name: string, plan: { name: string; freeVisits: number; endsAt: Date }, url: string) {
    return this.send(
      to,
      `${plan.name} is active · RoadMitra`,
      this.layout({
        preheader: 'Your road-side assistance plan is active',
        title: `You're covered, ${esc(name)} 🛡️`,
        body: `<b>${esc(plan.name)}</b> is now active till <b>${plan.endsAt.toLocaleDateString('en-IN')}</b>. You get <b>${plan.freeVisits} free emergency visits</b> (visit + convenience fee waived) and member discounts on doorstep services.`,
        cta: { label: 'View my plan', url },
      }),
    );
  }

  sendSosAlert(to: string, p: { bookingCode: string; raisedBy: string; role: string; note?: string | null; mapUrl?: string | null; adminUrl: string }) {
    return this.send(
      to,
      `🚨 SOS raised on booking ${p.bookingCode}`,
      this.layout({
        preheader: `${p.raisedBy} needs help`,
        title: '🚨 SOS alert — immediate attention needed',
        body: `<b>${esc(p.raisedBy)}</b> (${esc(p.role)}) raised an SOS on booking <b>${esc(p.bookingCode)}</b>.${p.note ? `<br><br>Note: “${esc(p.note)}”` : ''}${
          p.mapUrl ? `<br><br><a href="${p.mapUrl}" style="color:${BRAND.primary}">Open live location on map</a>` : ''
        }`,
        cta: { label: 'Open SOS console', url: p.adminUrl },
      }),
    );
  }

  sendLeadNotification(to: string, lead: { name: string; company: string; phone: string; email: string; city: string; fleetSize: number }, url: string) {
    return this.send(
      to,
      `New fleet enquiry: ${lead.company} (${lead.fleetSize} vehicles)`,
      this.layout({
        preheader: `${lead.company} · ${lead.city}`,
        title: 'New B2B fleet enquiry',
        body: `<b>${esc(lead.name)}</b> from <b>${esc(lead.company)}</b>, ${esc(lead.city)}<br>Fleet size: ${lead.fleetSize}<br>Phone: ${esc(lead.phone)} · Email: ${esc(lead.email)}`,
        cta: { label: 'Open leads', url },
      }),
    );
  }
}
