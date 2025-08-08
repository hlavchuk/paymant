// /.netlify/functions/paypal-capture
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));
exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  const { PAYPAL_CLIENT_ID, PAYPAL_SECRET } = process.env;
  if (!PAYPAL_CLIENT_ID || !PAYPAL_SECRET) return { statusCode: 500, body: JSON.stringify({ error: "Missing PayPal env" }) };

  const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_SECRET}`).toString("base64");
  const tokenRes = await fetch("https://api-m.paypal.com/v1/oauth2/token", {
    method:"POST",
    headers:{ "Authorization": `Basic ${auth}`, "Content-Type":"application/x-www-form-urlencoded" },
    body:"grant_type=client_credentials"
  });
  const token = await tokenRes.json();
  if (!token.access_token) return { statusCode: 500, body: JSON.stringify({ error: "No PayPal token", details: token }) };

  const body = JSON.parse(event.body || "{}");
  const orderID = body.orderID;
  const capRes = await fetch(`https://api-m.paypal.com/v2/checkout/orders/${orderID}/capture`, {
    method:"POST",
    headers:{ "Content-Type":"application/json", "Authorization": `Bearer ${token.access_token}` }
  });
  const out = await capRes.json();
  if (!out || !out.status) return { statusCode: 500, body: JSON.stringify({ error: "Capture failed", details: out }) };
  return { statusCode: 200, body: JSON.stringify(out) };
};