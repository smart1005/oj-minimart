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
  phone: "+234 901 538 1456",
  whatsapp: "2349015381456",
  email: "ojminimart10@gmail.com",
  address: {
    text: "Haggai's Plaza (after Old Dukes), Ikot-Ekpene Road, Umudike, Umuahia, Abia State",
    mapEmbedUrl:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d31772.67575294374!2d7.510401910839844!3d5.479813900000007!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x1042c5594434f36b%3A0xb6f0c9c7dc3892fe!2sDUKES%20PLAZA!5e0!3m2!1sen!2sng!4v1797617520066!5m2!1sen!2sng",
  },
  socialLinks: {
    facebook: "",
    instagram: "",
    youtube: "",
    // WhatsApp icon in the footer is built from `whatsapp` above.
  },

  description:
    "Foodstuffs, beverages, snacks, household items and the latest gadgets. Quality products, great prices and convenient online shopping.",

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
    : "https://oj-minimart.onrender.com/api",
};
