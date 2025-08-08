// Vercel serverless function: /api/create-payment
// Requires env: LIQPAY_PUBLIC_KEY, LIQPAY_PRIVATE_KEY
import crypto from "node:crypto";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { LIQPAY_PUBLIC_KEY, LIQPAY_PRIVATE_KEY } = process.env;
  if (!LIQPAY_PUBLIC_KEY || !LIQPAY_PRIVATE_KEY) {
    return res.status(500).json({ error: "Missing LiqPay keys in environment" });
  }

  try {
    const { busNumber, fromCity, toCity, travelDate, price, currency = "USD", resultUrl, serverUrl } = req.body || {};
    if (!price || !fromCity || !toCity) return res.status(400).json({ error: "price, fromCity, toCity are required" });

    const order_id = `buspay_${Date.now()}_${Math.floor(Math.random()*1e6)}`;
    const description = `Квиток ${fromCity} → ${toCity} (${busNumber || "без №"}) на ${travelDate || "дату не вказано"}`;

    const params = {
      public_key: LIQPAY_PUBLIC_KEY,
      version: 3,
      action: "pay",
      amount: Number(price).toFixed(2),
      currency,
      description,
      order_id,
      result_url: resultUrl || `${req.headers["x-forwarded-proto"] || "https"}://${req.headers.host}/success.html`,
      server_url: serverUrl || ""
    };

    const data = Buffer.from(JSON.stringify(params)).toString("base64");
    const signature = crypto.createHash("sha1").update(LIQPAY_PRIVATE_KEY + data + LIQPAY_PRIVATE_KEY).digest("base64");

    return res.status(200).json({
      checkout_url: "https://www.liqpay.ua/api/3/checkout",
      data,
      signature,
      order_id,
      params // for debugging (no private key)
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Internal error", details: String(e) });
  }
}
