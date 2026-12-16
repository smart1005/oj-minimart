// whatsapp.js — builds the WhatsApp "Enquire" link for a product.
// Uses the product's own WhatsApp number when set, otherwise the store's
// number from SITE_CONFIG.

function buildWhatsAppUrl(product, siteConfig) {
  siteConfig = siteConfig || window.SITE_CONFIG || {};
  const number = (product && product.whatsapp) || siteConfig.whatsapp;
  if (!number) return null;

  const symbol = (siteConfig.currency && siteConfig.currency.symbol) || "";
  const productUrl =
    typeof window !== "undefined" && product && product.id
      ? window.location.origin + "/products.html?id=" + product.id
      : "";

  const lines = [
    "Hello " + (siteConfig.businessName || "") + ", I'd like to enquire about:",
    product && product.name ? product.name : "",
    product && typeof product.price !== "undefined"
      ? "Price: " + symbol + Number(product.price).toLocaleString()
      : "",
    "Is it available?",
    productUrl,
  ].filter(Boolean);

  return (
    "https://wa.me/" + number + "?text=" + encodeURIComponent(lines.join("\n"))
  );
}
