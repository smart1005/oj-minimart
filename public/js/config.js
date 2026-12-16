// config.js — single source of truth for PUBLIC business configuration
// used by the frontend. NEVER put secrets here (no API secret keys, no
// service-account credentials). Only public-facing values belong in this file.
//
// Items marked PLACEHOLDER must be replaced with the owner's real details.
// Include this script BEFORE js/layout.js and BEFORE js/api.js on every page.

window.SITE_CONFIG = {
  // Core identity  (PLACEHOLDER name until the owner confirms the final brand)
  businessName: "OJ Minimart",
  shortName: "OJ",
  tagline: "Everything You Need, All in One Place.",
  logoUrl: "images/logo.png", // full logo with the name; empty = built-in cart icon + text

  // Contact  (PLACEHOLDER values)
  phone: "+234 801 234 5678",
  whatsapp: "2348012345678", // wa.me format: country code, no "+", no leading 0
  email: "support@ojminimart.com",
  address: {
    text: "Umuahia, Abia State, Nigeria",
    mapEmbedUrl: "", // paste a Google Maps embed URL to show a map; empty hides it
  },
  socialLinks: {
    facebook: "",
    instagram: "",
    youtube: "",
    // WhatsApp icon in the footer is built from `whatsapp` above.
  },

  description:
    "Your everyday essentials, groceries, household supplies and more. Quality products, great prices and convenient shopping.",

  // Commerce
  currency: { code: "NGN", symbol: "₦" },
  freeDeliveryThreshold: 15000, // shown in the top strip; set 0 to hide
  paymentMethods: ["Visa", "Mastercard", "Verve", "Bank Transfer"], // footer badges

  // Branding (mirrors css/theme.css tokens)
  colors: { primary: "#0B857F", deep: "#07494F", accent: "#F39A35" },

  storeType: "minimart",

  // Backend API base URL. "/api" = same origin (frontend and API served by
  // one Express service). Use a full URL only if hosted separately.
  // On your own computer the API is on the same address; once live, the pages
  // (Firebase Hosting) call the backend on Render. Replace the URL below with
  // your real Render address after you deploy it.
  apiBaseUrl: ["localhost", "127.0.0.1"].includes(location.hostname)
    ? "/api"
    : "https://YOUR-APP-NAME.onrender.com/api",
};
