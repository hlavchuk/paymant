// Netlify Function: /.netlify/functions/create-payment
// Requires env: LIQPAY_PUBLIC_KEY, LIQPAY_PRIVATE_KEY
const crypto = require("crypto");

exports.handler = async (event, context) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };

  const { LIQPAY_PUBLIC_KEY, LIQPAY_PRIVATE_KEY } = process.env;
  if (!LIQPAY_PUBLIC_KEY || !LIQPAY_PRIVATE_KEY) {
    return { statusCode: 500, body: JSON.stringify({ error: "Missing LiqPay keys in environment" }) };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const { busNumber, fromCity, toCity, travelDate, price, currency = "USD", resultUrl, serverUrl } = body;
    if (!price || !fromCity || !toCity) return { statusCode: 400, body: JSON.stringify({ error: "price, fromCity, toCity are required" }) };

    const order_id = `buspay_${Date.now()}_${Math.floor(Math.random()*1e6)}`;
    const description = `Квиток ${fromCity} → ${toCity} (${busNumber || "без №"}) на ${travelDate || "дату не вказано"}`;

    const host = event.headers["x-forwarded-host"] || event.headers.host;
    const proto = event.headers["x-forwarded-proto"] || "https";

    const params = {
      public_key: LIQPAY_PUBLIC_KEY,
      version: 3,
      action: "pay",
      amount: Number(price).toFixed(2),
      currency,
      description,
      order_id,
      result_url: resultUrl || `${proto}://${host}/success.html`,
      server_url: serverUrl || ""
    };

    const data = Buffer.from(JSON.stringify(params)).toString("base64");
    const signature = crypto.createHash("sha1").update(LIQPAY_PRIVATE_KEY + data + LIQPAY_PRIVATE_KEY).digest("base64");

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({ checkout_url: "https://www.liqpay.ua/api/3/checkout", data, signature, order_id, params })
    };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: "Internal error", details: String(e) }) };
  }
};
