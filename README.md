# OJ Minimart (placeholder brand)

Rebuilt from the smartdev-commerce template.

## Status
- DONE: storefront frontend (home, products, header/footer, quick view, WhatsApp "Enquire"),
  brand tokens in `public/css/theme.css`, business details in `public/js/config.js` (PLACEHOLDERS).
- DONE (backend, backward compatible): `/api/products` filters/sort/pagination, `/api/products/best-sellers`.
- TODO: replace Paystack with Flutterwave (`controllers/paymentController.js`, `public/checkout.html`).
- TODO: stock must be deducted only AFTER verified payment (currently deducted in `orderController.createOrder`).
- TODO: admin product form needs `compareAtPrice` (original price) so Special Offers can show discounts.
- TODO: new Firebase project + Cloudinary account; fill `.env` from `.env.example`; set `.firebaserc`.
- TODO: SEO meta, sitemap/robots once the domain is final.
