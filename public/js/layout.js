// layout.js — applies window.SITE_CONFIG to the shared parts of every page
// and injects the storefront shell (header + footer) on customer pages.
//
//  • Customer pages: any page with <body data-shell> (or a legacy
//    .top-bar containing [data-site-brand]) gets the new header, and any
//    <footer> / body[data-shell] gets the new footer.
//  • Admin pages keep their own .top-bar; only [data-admin-brand] is filled.
//
// Include AFTER js/config.js. Exposes: formatPrice(), updateCartCount().

(function () {
  const cfg = window.SITE_CONFIG || {};
  const API = cfg.apiBaseUrl || "/api";
  const esc = (s) =>
    String(s == null ? "" : s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );

  // ---------- public helpers ----------
  window.formatPrice = function (amount) {
    const symbol = (cfg.currency && cfg.currency.symbol) || "";
    return symbol + Number(amount || 0).toLocaleString();
  };
  window.updateCartCount = function () {
    let total = 0;
    try {
      total = JSON.parse(localStorage.getItem("cart") || "[]").reduce(
        (s, i) => s + (i.quantity || 0),
        0,
      );
    } catch (e) {}
    document.querySelectorAll("#cartCount").forEach((el) => {
      el.textContent = total;
      el.style.display = total ? "" : "none";
    });
  };

  // ---------- icons ----------
  const I = {
    search:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h3l2.6 12.4a2 2 0 002 1.6h8.1a2 2 0 002-1.5L21 7H6"/><circle cx="10" cy="20.5" r="1.4"/><circle cx="18" cy="20.5" r="1.4"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    truck:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px"><path d="M1 4h13v12H1zM14 8h5l4 4v4h-9"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
    wa: '<svg viewBox="0 0 32 32"><path d="M16.001 3C9.373 3 4 8.373 4 15c0 2.34.652 4.527 1.786 6.393L4 29l7.822-1.75A11.94 11.94 0 0016.001 27C22.628 27 28 21.627 28 15S22.628 3 16.001 3zm0 21.75c-1.94 0-3.75-.57-5.27-1.55l-.378-.24-4.64 1.04 1.04-4.52-.25-.4A9.72 9.72 0 016.25 15c0-5.38 4.38-9.75 9.75-9.75S25.75 9.62 25.75 15 21.37 24.75 16.001 24.75zm5.4-7.32c-.296-.148-1.75-.864-2.02-.963-.27-.1-.468-.148-.665.148-.198.296-.76.963-.932 1.16-.172.198-.344.222-.64.074-.296-.148-1.25-.46-2.38-1.47-.88-.785-1.474-1.754-1.647-2.05-.172-.296-.018-.456.13-.603.134-.133.296-.345.444-.518.148-.173.198-.296.296-.494.099-.198.05-.37-.025-.518-.074-.148-.665-1.6-.91-2.19-.24-.577-.484-.5-.665-.51-.172-.008-.37-.01-.567-.01s-.518.074-.79.37c-.271.296-1.037 1.014-1.037 2.47 0 1.457 1.062 2.865 1.21 3.062.148.198 2.09 3.19 5.06 4.474.707.305 1.258.487 1.688.623.709.226 1.354.194 1.864.118.569-.085 1.75-.716 2-1.407.247-.692.247-1.285.173-1.408-.074-.123-.271-.198-.567-.346z"/></svg>',
    fb: '<svg viewBox="0 0 24 24"><path d="M14 8.5V6.8c0-.8.2-1.3 1.4-1.3H17V2.2C16.7 2.1 15.8 2 14.700 2 12.200 2 10.500 3.500 10.500 6.200v2.300H8v3.300h2.500V22H14V11.800h2.600l.4-3.300H14z"/></svg>',
    ig: '<svg viewBox="0 0 24 24"><path d="M7 2h10a5 5 0 015 5v10a5 5 0 01-5 5H7a5 5 0 01-5-5V7a5 5 0 015-5zm0 2a3 3 0 00-3 3v10a3 3 0 003 3h10a3 3 0 003-3V7a3 3 0 00-3-3H7zm5 3.500A4.500 4.500 0 1112 16.500 4.500 4.500 0 0112 7.500zm0 2A2.500 2.500 0 1012 14.500 2.500 2.500 0 0012 9.500zM17.500 6a1 1 0 110 2 1 1 0 010-2z"/></svg>',
    yt: '<svg viewBox="0 0 24 24"><path d="M21.600 7.200a2.500 2.500 0 00-1.800-1.800C18.200 5 12 5 12 5s-6.200 0-7.800.4A2.500 2.500 0 002.400 7.200C2 8.800 2 12 2 12s0 3.200.4 4.800a2.500 2.500 0 001.800 1.800C5.800 19 12 19 12 19s6.200 0 7.800-.4a2.500 2.500 0 001.800-1.800c.4-1.600.4-4.800.4-4.800s0-3.200-.4-4.800zM10 15V9l5.200 3L10 15z"/></svg>',
    pin: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8fd6d0" stroke-width="2" stroke-linecap="round"><path d="M12 22s7-6.100 7-12a7 7 0 10-14 0c0 5.900 7 12 7 12z"/><circle cx="12" cy="10" r="2.500"/></svg>',
    mail: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8fd6d0" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    phone:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8fd6d0" stroke-width="2" stroke-linecap="round"><path d="M5 4h4l2 5-2.500 1.500a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/></svg>',
  };
  window.SITE_ICONS = I;

  // Brand logo: shopping basket mark (no external image needed)
  function logoHTML() {
    if (cfg.logoUrl)
      return (
        '<img src="' +
        esc(cfg.logoUrl) +
        '" alt="' +
        esc(cfg.businessName) +
        '" />'
      );
    return '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 9h6l5 21h19l5-15H14" fill="none" stroke="#0B857F" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 17h24l-3.400 12H19z" fill="#E3F3F1"/><path d="M23 21c3-4 8-3 8 0-3 0-6 1-8 0z" fill="#0B857F"/><path d="M31 21c2.500-4 6.500-3.500 7 0-3 .5-5 1-7 0z" fill="#07494F"/><circle cx="20" cy="38" r="3" fill="#07494F"/><circle cx="34" cy="38" r="3" fill="#07494F"/></svg>';
  }
  function brandTextHTML() {
    if (cfg.logoUrl) return ""; // the logo image already contains the name
    const name = cfg.businessName || "";
    const short = cfg.shortName || "";
    if (short && name.indexOf(short) === 0) {
      const rest = name.slice(short.length).trim();
      return esc(short) + (rest ? "<small>" + esc(rest) + "</small>" : "");
    }
    return esc(name);
  }

  // ---------- header ----------
  function headerHTML() {
    const free = cfg.freeDeliveryThreshold
      ? I.truck +
        " <b>Free Delivery</b> on Orders Above " +
        window.formatPrice(cfg.freeDeliveryThreshold)
      : "";
    const page = location.pathname.split("/").pop() || "index.html";
    const act = (f) => (page === f ? " active" : "");
    return (
      '<header class="site-header">' +
      '<div class="strip"><div class="wrap"><div>' +
      free +
      "</div><div>" +
      '<a href="about.html#contact">Help</a><a href="about.html#contact">Contact Us</a><a href="orders.html">Track Order</a></div></div></div>' +
      '<div class="header-main"><div class="wrap">' +
      '<button class="menu-btn" id="menuBtn" aria-label="Menu">' +
      I.menu +
      "</button>" +
      '<a class="brand" href="index.html" aria-label="' +
      esc(cfg.businessName) +
      ' home">' +
      logoHTML() +
      '<span class="brand-text">' +
      brandTextHTML() +
      "</span></a>" +
      '<form class="search" id="siteSearch" role="search"><label class="sr-only" for="navSearch">Search</label>' +
      '<input type="text" id="navSearch" placeholder="Search for products, brands and categories..." autocomplete="off" />' +
      '<button type="submit" aria-label="Search">' +
      I.search +
      "</button></form>" +
      '<div class="header-actions">' +
      '<a class="h-action" href="login.html" id="accountLink">' +
      I.user +
      '<span class="h-label"><span id="accountText">Login / Sign Up</span></span></a>' +
      '<a class="h-action" href="cart.html" aria-label="Cart">' +
      I.cart +
      '<span class="cart-count" id="cartCount">0</span><span class="h-label">Cart</span></a>' +
      '<a id="authLink" hidden></a>' +
      "</div></div></div>" +
      '<div class="nav-bar" id="navBar"><div class="wrap"><nav>' +
      '<a class="nav-link' +
      act("index.html") +
      '" href="index.html">Home</a>' +
      '<a class="nav-link' +
      act("products.html") +
      '" href="products.html">All Products</a>' +
      '<div class="dd" id="catDD"><button type="button" aria-haspopup="true">Categories <span aria-hidden="true">&#9662;</span></button>' +
      '<div class="dd-menu" id="catMenu"><div class="dd-empty">Loading…</div></div></div>' +
      '<a class="nav-link" href="products.html?sort=newest">New Arrivals</a>' +
      '<a class="nav-link" href="products.html?offers=true">Special Offers</a>' +
      '<a class="nav-link" href="about.html#contact">Contact Us</a>' +
      "</nav></div></div></header>"
    );
  }

  // ---------- footer ----------
  function footerHTML() {
    const s = cfg.socialLinks || {};
    const social = (href, icon, label) =>
      href
        ? '<a href="' +
          esc(href) +
          '" target="_blank" rel="noopener" aria-label="' +
          label +
          '">' +
          icon +
          "</a>"
        : "";
    const waLink = cfg.whatsapp
      ? '<a href="https://wa.me/' +
        esc(cfg.whatsapp) +
        '" target="_blank" rel="noopener" aria-label="WhatsApp">' +
        I.wa +
        "</a>"
      : "";
    const pays = (cfg.paymentMethods || [])
      .map((p) => "<span>" + esc(p) + "</span>")
      .join("");
    return (
      '<section class="newsletter"><div class="wrap"><div><h3>Stay Updated!</h3><p>Get the latest deals and offers straight to your inbox.</p></div>' +
      '<form class="news-form" id="newsForm"><input type="email" placeholder="Enter your email address..." required aria-label="Email address" /><button type="submit">Subscribe</button></form></div></section>' +
      '<footer class="site-footer"><div class="wrap footer-grid">' +
      '<div class="f-brand"><a class="brand" href="index.html">' +
      logoHTML() +
      '<span class="brand-text">' +
      brandTextHTML() +
      "</span></a>" +
      "<p>" +
      esc(cfg.tagline || "") +
      '</p><div class="socials">' +
      social(s.facebook, I.fb, "Facebook") +
      social(s.instagram, I.ig, "Instagram") +
      social(s.youtube, I.yt, "YouTube") +
      waLink +
      "</div></div>" +
      '<div><h4>Quick Links</h4><a href="index.html">Home</a><a href="products.html">All Products</a><a href="products.html">Categories</a><a href="products.html?sort=newest">New Arrivals</a><a href="products.html?offers=true">Special Offers</a><a href="about.html#contact">Contact Us</a></div>' +
      '<div><h4>Customer Support</h4><a href="about.html#contact">Help Centre</a><a href="orders.html">Track Order</a><a href="about.html#faq">FAQs</a><a href="about.html#terms">Terms &amp; Conditions</a><a href="about.html#privacy">Privacy Policy</a></div>' +
      "<div><h4>Contact Us</h4>" +
      '<div class="contact-line">' +
      I.phone +
      "<span data-business-phone>" +
      esc(cfg.phone) +
      "</span></div>" +
      '<div class="contact-line">' +
      I.mail +
      '<a data-business-email href="mailto:' +
      esc(cfg.email) +
      '">' +
      esc(cfg.email) +
      "</a></div>" +
      '<div class="contact-line">' +
      I.pin +
      "<span data-business-address>" +
      esc((cfg.address || {}).text) +
      "</span></div></div>" +
      '<div><h4>We Accept</h4><div class="pay-badges">' +
      pays +
      "</div></div></div>" +
      '<div class="footer-bottom"><div class="wrap"><span>&copy; ' +
      new Date().getFullYear() +
      " " +
      esc(cfg.businessName) +
      ". All rights reserved.</span><b>Shop Smart. Live Better.</b></div></div></footer>"
    );
  }

  function floatWA() {
    if (!cfg.whatsapp || document.querySelector(".whatsapp-float")) return;
    const a = document.createElement("a");
    a.className = "whatsapp-float";
    a.target = "_blank";
    a.rel = "noopener";
    a.setAttribute("aria-label", "Chat on WhatsApp");
    a.href = "https://wa.me/" + cfg.whatsapp;
    a.innerHTML = I.wa;
    document.body.appendChild(a);
  }

  function injectShell() {
    const body = document.body;
    const legacyBar = document.querySelector(".top-bar [data-site-brand]");
    const wantsShell = body.hasAttribute("data-shell") || legacyBar;
    if (!wantsShell) return;

    // Header
    const host = document.createElement("div");
    host.id = "site-header";
    host.innerHTML = headerHTML();
    const oldBar = legacyBar
      ? legacyBar.closest(".top-bar")
      : document.querySelector(".top-bar");
    if (oldBar) oldBar.replaceWith(host);
    else body.insertBefore(host, body.firstChild);

    // Footer
    const fHost = document.createElement("div");
    fHost.id = "site-footer";
    fHost.innerHTML = footerHTML();
    const oldFooter = document.querySelector("body > footer, footer");
    if (oldFooter) oldFooter.replaceWith(fHost);
    else body.appendChild(fHost);

    wireHeader();
  }

  function wireHeader() {
    const menuBtn = document.getElementById("menuBtn");
    const nav = document.getElementById("navBar");
    if (menuBtn)
      menuBtn.addEventListener("click", () => nav.classList.toggle("open"));
    const dd = document.getElementById("catDD");
    if (dd)
      dd.querySelector("button").addEventListener("click", () =>
        dd.classList.toggle("open"),
      );

    const form = document.getElementById("siteSearch");
    if (form)
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const q = document.getElementById("navSearch").value.trim();
        location.href =
          "products.html" + (q ? "?search=" + encodeURIComponent(q) : "");
      });
    // prefill search on products page
    const urlQ = new URLSearchParams(location.search).get("search");
    if (urlQ && document.getElementById("navSearch"))
      document.getElementById("navSearch").value = urlQ;

    // Account link
    const link = document.getElementById("accountLink");
    const text = document.getElementById("accountText");
    try {
      const user = JSON.parse(localStorage.getItem("customerUser") || "null");
      if (user && localStorage.getItem("customerToken") && link) {
        const first = String(user.name || "Account").split(" ")[0];
        text.textContent = "My Account (" + first + ")";
        link.href = "account.html";
      }
    } catch (e) {}

    // Categories dropdown (dynamic from API)
    fetch(API + "/categories")
      .then((r) => r.json())
      .then((d) => {
        const menu = document.getElementById("catMenu");
        if (!menu) return;
        const cats = d.categories || [];
        menu.innerHTML = cats.length
          ? cats
              .map(
                (c) =>
                  '<a href="products.html?category=' +
                  encodeURIComponent(c.name) +
                  '">' +
                  esc(c.name) +
                  "</a>",
              )
              .join("")
          : '<div class="dd-empty">No categories yet</div>';
      })
      .catch(() => {
        const menu = document.getElementById("catMenu");
        if (menu)
          menu.innerHTML = '<div class="dd-empty">Unavailable right now</div>';
      });

    // Newsletter (placeholder: no backend yet)
    const nf = document.getElementById("newsForm");
    if (nf)
      nf.addEventListener("submit", (e) => {
        e.preventDefault();
        nf.querySelector("input").value = "";
        if (window.showToast) window.showToast("Thanks for subscribing!");
        else alert("Thanks for subscribing!");
      });
  }

  // ---------- identity bindings (kept from the original template) ----------
  function applyIdentity() {
    document
      .querySelectorAll("[data-site-brand]")
      .forEach((el) => (el.textContent = cfg.businessName || ""));
    document
      .querySelectorAll("[data-admin-brand]")
      .forEach(
        (el) => (el.textContent = (cfg.businessName || "") + " — Admin"),
      );
    document
      .querySelectorAll("[data-business-copyright]")
      .forEach(
        (el) =>
          (el.textContent =
            (cfg.businessName || "") + ". All rights reserved."),
      );
    document.querySelectorAll("[data-business-map]").forEach((el) => {
      if (cfg.address && cfg.address.mapEmbedUrl)
        el.setAttribute("src", cfg.address.mapEmbedUrl);
      else el.style.display = "none";
    });
    document.querySelectorAll("[data-currency-code]").forEach((el) => {
      if (cfg.currency && cfg.currency.code) el.textContent = cfg.currency.code;
    });
    document.querySelectorAll("[data-business-whatsapp]").forEach((el) => {
      if (!cfg.whatsapp) return;
      el.setAttribute("href", "https://wa.me/" + cfg.whatsapp);
      el.textContent = "WhatsApp: " + (cfg.phone || cfg.whatsapp);
    });
    document
      .querySelectorAll(".whatsapp-float")
      .forEach(
        (el) =>
          cfg.whatsapp &&
          el.setAttribute("href", "https://wa.me/" + cfg.whatsapp),
      );
    if (cfg.businessName)
      document.title = document.title.replace(
        /Your Business Name/g,
        cfg.businessName,
      );
  }

  function run() {
    injectShell();
    applyIdentity();
    if (document.getElementById("site-header")) floatWA(); // storefront only, not admin
    window.updateCartCount();
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", run);
  else run();
  window.addEventListener(
    "pageshow",
    (e) => e.persisted && window.updateCartCount(),
  );
})();