import { palette } from '@/config/theme';
import { money } from '@/utils/format';

const loadRazorpay = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });

/**
 * Opens Razorpay checkout for an order created by the API, or a demo
 * confirmation when the API runs without Razorpay keys (mock mode).
 * Resolves with { paymentId, signature } or rejects if the user closes it.
 */
export function openCheckout({ order, modal, title, prefill }) {
  return new Promise((resolve, reject) => {
    if (order.mock) {
      modal.confirm({
        title: 'Demo payment mode',
        content: `Razorpay keys are not configured, so this is a simulated payment of ${money(order.amount / 100)}.`,
        okText: 'Pay (demo)',
        onOk: () => resolve({ paymentId: `pay_demo_${Date.now()}`, signature: 'mock_signature' }),
        onCancel: () => reject(new Error('cancelled')),
      });
      return;
    }
    loadRazorpay().then((ok) => {
      if (!ok || !window.Razorpay) {
        reject(new Error('Could not load the payment gateway. Check your connection.'));
        return;
      }
      new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: 'RoadMitra',
        description: title ?? order.description,
        prefill,
        theme: { color: palette.primary },
        modal: { ondismiss: () => reject(new Error('cancelled')) },
        handler: (r) => resolve({ paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }),
      }).open();
    });
  });
}
