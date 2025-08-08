// /api/paypal-create-order
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const { PAYPAL_CLIENT_ID, PAYPAL_SECRET } = process.env;
  if (!PAYPAL_CLIENT_ID || !PAYPAL_SECRET) return res.status(500).json({ error: "Missing PayPal env" });

  const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_SECRET}`).toString("base64");
  const tokenRes = await fetch("https://api-m.paypal.com/v1/oauth2/token", {
    method:"POST",
    headers:{ "Authorization": `Basic ${auth}`, "Content-Type":"application/x-www-form-urlencoded" },
    body:"grant_type=client_credentials"
  });
  const token = await tokenRes.json();
  if (!token.access_token) return res.status(500).json({ error: "No PayPal token", details: token });

  const { price = 1, currency = "USD", description = "BusPay ticket" } = req.body || {};
  const orderRes = await fetch("https://api-m.paypal.com/v2/checkout/orders", {
    method:"POST",
    headers:{ "Content-Type":"application/json", "Authorization": `Bearer ${token.access_token}` },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [{
        amount: { currency_code: currency, value: Number(price).toFixed(2) },
        description
      }]
    })
  });
  const order = await orderRes.json();
  if (!order.id) return res.status(500).json({ error: "Create order failed", details: order });
  res.status(200).json({ id: order.id });
}