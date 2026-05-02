const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

exports.handler = async (event) => {
  const { customerEmail, orderDetails, depositAmount } = JSON.parse(event.body);

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    customer_email: customerEmail,
    line_items: [{
      price_data: {
        currency: 'usd',
        product_data: { name: `Sweetery 27 — Custom Order Deposit` },
        unit_amount: Math.round(depositAmount * 100),
      },
      quantity: 1,
    }],
    mode: 'payment',
    success_url: `${process.env.URL}/success.html`,
    cancel_url: `${process.env.URL}/form.html`,
    metadata: { type: 'deposit', orderDetails }
  });

  return {
    statusCode: 200,
    body: JSON.stringify({ url: session.url })
  };
};