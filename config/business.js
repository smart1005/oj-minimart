// config/business.js — central backend business configuration.
//
// This holds business-identity/defaults that controllers previously had
// hardcoded (Paystack callback URL, Cloudinary folder, WhatsApp fallback
// number, currency, business name). It is NOT for secrets — API keys and
// credentials stay in environment variables only (see .env.example).
//
// Every value below has a default that matches the app's current live
// behavior, so leaving these environment variables unset changes nothing.

const business = {
  businessName: process.env.BUSINESS_NAME || "OJ Minimart",

  // wa.me format: country code, no "+", no leading 0. Used as the
  // fallback WhatsApp number for products that don't set their own.
  whatsappNumber: process.env.BUSINESS_WHATSAPP_NUMBER || "2348012345678",

  currency: {
    code: process.env.BUSINESS_CURRENCY_CODE || "NGN",
    symbol: process.env.BUSINESS_CURRENCY_SYMBOL || "\u20A6",
  },

  cloudinaryFolder: process.env.CLOUDINARY_UPLOAD_FOLDER || "oj-minimart",

  // Where Paystack redirects the customer after a payment attempt.
  // Leave empty to use this server's own /order-success.html.
  paystackCallbackUrl:
    process.env.PAYSTACK_CALLBACK_URL || "",

  // Reserved for a later phase — not used for behavior yet.
  storeType: process.env.STORE_TYPE || "ecommerce",
};

module.exports = business;
