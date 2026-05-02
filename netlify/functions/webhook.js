const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY);

exports.handler = async (event) => {
  const sig = event.headers['stripe-signature'];
  let stripeEvent;

  try {
    stripeEvent = stripe.webhooks.constructEvent(
      event.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    return { statusCode: 400, body: `Webhook Error: ${err.message}` };
  }

  if (stripeEvent.type === 'checkout.session.completed') {
    const session = stripeEvent.data.object;
    const isDeposit = session.metadata.type === 'deposit';

    // Email to customer
    await resend.emails.send({
      from: 'orders@sweetery27.com',
      to: session.customer_email,
      subject: isDeposit
        ? 'Your Sweetery 27 deposit is confirmed!'
        : 'Your Sweetery 27 order is confirmed!',
      html: isDeposit
        ? `<p>Hi! Your deposit has been received. We'll be in touch soon to confirm your order details.</p>`
        : `<p>Hi! Your order is confirmed. We'll see you at pickup!</p>`
    });

    // Email to Sweetery 27
    await resend.emails.send({
      from: 'orders@sweetery27.com',
      to: 'hello@sweetery27.com',
      subject: isDeposit ? 'New deposit received!' : 'New drop order received!',
      html: `<p>Payment received from ${session.customer_email}. Amount: $${session.amount_total / 100}</p>`
    });
  }

  return { statusCode: 200, body: 'OK' };
};