// store.js — shared storefront logic: cart, toast, product cards, quick view,
// category art. Include after config.js, layout.js, api.js, whatsapp.js.
(function () {
  const cfg = window.SITE_CONFIG || {};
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
  const fmt = (n) => window.formatPrice(n);

  // ---------- cart (browser only; stock is NOT touched until payment) ----------
  function getCart() {
    try {
      return JSON.parse(localStorage.getItem("cart") || "[]");
    } catch (e) {
      return [];
    }
  }
  function saveCart(c) {
    localStorage.setItem("cart", JSON.stringify(c));
    window.updateCartCount && window.updateCartCount();
  }
  function addToCart(product, qty) {
    qty = qty || 1;
    const stock = Number(product.stock);
    if (!(stock > 0))
      return showToast("Sorry, this item is out of stock", false);
    const cart = getCart();
    const ex = cart.find((i) => i.productId === product.id);
    const have = ex ? ex.quantity : 0;
    if (have + qty > stock) {
      return showToast("Only " + stock + " in stock", false);
    }
    if (ex) {
      ex.quantity += qty;
      ex.price = product.price;
    } else
      cart.push({
        productId: product.id,
        name: product.name,
        price: product.price,
        image: (product.images && product.images[0]) || "",
        quantity: qty,
      });
    saveCart(cart);
    showToast("Added to cart", true);
  }

  // ---------- toast ----------
  function showToast(msg, withLink) {
    let t = document.getElementById("toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "toast";
      t.className = "toast";
      document.body.appendChild(t);
    }
    t.innerHTML =
      "<span>" +
      esc(msg) +
      "</span>" +
      (withLink ? '<a href="cart.html">View Cart</a>' : "");
    t.classList.add("show");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => t.classList.remove("show"), 3000);
  }
  window.showToast = showToast;

  // ---------- helpers ----------
  const discountPct = (p) =>
    p.compareAtPrice && Number(p.compareAtPrice) > Number(p.price)
      ? Math.round((1 - Number(p.price) / Number(p.compareAtPrice)) * 100)
      : 0;

  const NO_IMG =
    '<span class="no-img"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg></span>';
  const WA = window.SITE_ICONS ? window.SITE_ICONS.wa : "";
  const CART_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h3l2.600 12.400a2 2 0 002 1.600h8.100a2 2 0 002-1.500L21 7H6"/><circle cx="10" cy="20.500" r="1.400"/><circle cx="18" cy="20.500" r="1.400"/></svg>';

  function stockInfo(p) {
    const s = Number(p.stock);
    if (!(s > 0)) return { cls: "out", text: "Out of stock", out: true };
    if (s <= 5) return { cls: "low", text: "Only " + s + " left", out: false };
    return { cls: "", text: "In stock", out: false };
  }
  function priceHTML(p) {
    return (
      fmt(p.price) +
      (discountPct(p)
        ? '<span class="old">' + fmt(p.compareAtPrice) + "</span>"
        : "")
    );
  }
  function imgHTML(p) {
    const src = p.images && p.images[0];
    return src
      ? '<img src="' +
          esc(src) +
          '" alt="' +
          esc(p.name) +
          '" loading="lazy" />'
      : NO_IMG;
  }

  // ---------- product card ----------
  function productCard(p) {
    const el = document.createElement("article");
    el.className = "p-card";
    const st = stockInfo(p),
      pct = discountPct(p);
    const wa =
      typeof buildWhatsAppUrl === "function" ? buildWhatsAppUrl(p, cfg) : null;
    el.innerHTML =
      '<div class="p-img" title="Quick view">' +
      (st.out
        ? '<span class="p-badge oos">Sold out</span>'
        : pct
          ? '<span class="p-badge">-' + pct + "%</span>"
          : "") +
      imgHTML(p) +
      "</div>" +
      '<div class="p-body"><h3 class="p-name">' +
      esc(p.name) +
      "</h3>" +
      (p.category ? '<span class="p-cat">' + esc(p.category) + "</span>" : "") +
      '<div class="p-price">' +
      priceHTML(p) +
      "</div>" +
      '<span class="p-stock ' +
      st.cls +
      '">' +
      st.text +
      "</span>" +
      '<div class="p-actions"><button class="btn-cart" ' +
      (st.out ? "disabled" : "") +
      ">" +
      CART_ICON +
      (st.out ? "Out of Stock" : "Add to Cart") +
      "</button>" +
      (wa
        ? '<a class="btn-enquire" href="' +
          esc(wa) +
          '" target="_blank" rel="noopener" title="Enquire on WhatsApp" aria-label="Enquire about ' +
          esc(p.name) +
          ' on WhatsApp">' +
          WA +
          "</a>"
        : "") +
      "</div></div>";
    el.querySelector(".p-img").addEventListener("click", () =>
      openQuickView(p),
    );
    el.querySelector(".p-name").addEventListener("click", () =>
      openQuickView(p),
    );
    el.querySelector(".p-name").style.cursor = "pointer";
    const btn = el.querySelector(".btn-cart");
    if (!st.out) btn.addEventListener("click", () => addToCart(p, 1));
    return el;
  }

  function fillGrid(container, products, emptyTitle, emptyText) {
    container.innerHTML = "";
    if (!products.length) {
      container.innerHTML =
        '<div class="state-box"><b>' +
        esc(emptyTitle || "Nothing here yet") +
        "</b>" +
        esc(emptyText || "") +
        "</div>";
      return;
    }
    products.forEach((p) => container.appendChild(productCard(p)));
  }
  function skeletons(container, n) {
    container.innerHTML = Array.from(
      { length: n || 4 },
      () => '<div class="skeleton skeleton-card"></div>',
    ).join("");
  }

  // ---------- quick view ----------
  function ensureModal() {
    let ov = document.getElementById("quickViewOverlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "quickViewOverlay";
      ov.className = "modal-overlay";
      ov.innerHTML =
        '<div class="modal-box" id="quickViewBox" role="dialog" aria-modal="true"></div>';
      document.body.appendChild(ov);
      ov.addEventListener("click", (e) => {
        if (e.target === ov) closeQuickView();
      });
      document.addEventListener(
        "keydown",
        (e) => e.key === "Escape" && closeQuickView(),
      );
    }
    return ov;
  }
  function closeQuickView() {
    const ov = document.getElementById("quickViewOverlay");
    if (ov) ov.classList.remove("show");
  }
  function openQuickView(p) {
    const ov = ensureModal();
    const box = document.getElementById("quickViewBox");
    const st = stockInfo(p),
      pct = discountPct(p);
    const wa =
      typeof buildWhatsAppUrl === "function" ? buildWhatsAppUrl(p, cfg) : null;
    let qty = 1;
    box.innerHTML =
      '<button class="modal-close" aria-label="Close">&#10005;</button>' +
      '<div class="m-img">' +
      imgHTML(p) +
      "</div>" +
      '<div class="m-body"><h3>' +
      esc(p.name) +
      "</h3>" +
      '<div class="p-cat">' +
      esc([p.category, p.brand].filter(Boolean).join(" · ")) +
      "</div>" +
      '<div class="p-price" style="font-size:24px">' +
      priceHTML(p) +
      (pct
        ? ' <span class="p-badge" style="position:static;display:inline-block;margin-left:8px">-' +
          pct +
          "%</span>"
        : "") +
      "</div>" +
      '<span class="p-stock ' +
      st.cls +
      '">' +
      st.text +
      "</span>" +
      '<p class="m-desc">' +
      esc(p.description || "") +
      "</p>" +
      (st.out
        ? ""
        : '<div class="qty"><button type="button" data-d="-1">&minus;</button><span id="qvQty">1</span><button type="button" data-d="1">+</button></div>') +
      '<div class="p-actions"><button class="btn-cart" id="qvAdd" ' +
      (st.out ? "disabled" : "") +
      ">" +
      CART_ICON +
      (st.out ? "Out of Stock" : "Add to Cart") +
      "</button>" +
      (wa
        ? '<a class="btn btn-ghost" style="border-color:var(--brand);color:var(--brand)!important;padding:9px 18px;font-size:14px" href="' +
          esc(wa) +
          '" target="_blank" rel="noopener">' +
          WA.replace(
            "<svg",
            '<svg style="width:18px;height:18px;fill:currentColor"',
          ) +
          " Enquire</a>"
        : "") +
      "</div></div>";
    ov.classList.add("show");
    box.querySelector(".modal-close").addEventListener("click", closeQuickView);
    box.querySelectorAll(".qty button").forEach((b) =>
      b.addEventListener("click", () => {
        qty = Math.min(
          Math.max(1, qty + Number(b.dataset.d)),
          Number(p.stock) || 1,
        );
        document.getElementById("qvQty").textContent = qty;
      }),
    );
    if (!st.out)
      document.getElementById("qvAdd").addEventListener("click", () => {
        addToCart(p, qty);
        closeQuickView();
      });
  }

  // ---------- category art (used when a category has no image) ----------
  const ART = {
    drink:
      '<svg viewBox="0 0 48 48"><rect x="18" y="12" width="12" height="30" rx="4" fill="#0B857F"/><rect x="21" y="5" width="6" height="8" rx="2" fill="#07494F"/><rect x="18" y="22" width="12" height="10" fill="#fff" opacity=".85"/></svg>',
    snack:
      '<svg viewBox="0 0 48 48"><path d="M10 8h28l-2 34H12z" fill="#F39A35"/><path d="M10 8h28v6H10z" fill="#d97f1a"/><circle cx="24" cy="28" r="7" fill="#fff" opacity=".85"/></svg>',
    care: '<svg viewBox="0 0 48 48"><rect x="14" y="16" width="20" height="26" rx="5" fill="#2fb1a3"/><rect x="19" y="8" width="10" height="9" rx="2" fill="#07494F"/><rect x="17" y="24" width="14" height="9" rx="2" fill="#fff" opacity=".85"/></svg>',
    clean:
      '<svg viewBox="0 0 48 48"><rect x="14" y="20" width="18" height="22" rx="4" fill="#2f7fd0"/><rect x="18" y="12" width="10" height="9" fill="#07494F"/><path d="M28 12h10v4H28z" fill="#07494F"/><rect x="17" y="27" width="12" height="8" rx="2" fill="#fff" opacity=".85"/></svg>',
    home: '<svg viewBox="0 0 48 48"><path d="M6 24L24 8l18 16v18H6z" fill="#0B857F"/><rect x="19" y="28" width="10" height="14" fill="#E3F3F1"/></svg>',
    baby: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="15" fill="#f2c9a0"/><circle cx="18.500" cy="23" r="2" fill="#4a3320"/><circle cx="29.500" cy="23" r="2" fill="#4a3320"/><path d="M19 30q5 4 10 0" fill="none" stroke="#4a3320" stroke-width="2" stroke-linecap="round"/><path d="M18 11q6-6 12 0" fill="none" stroke="#4a3320" stroke-width="3" stroke-linecap="round"/></svg>',
    food: '<svg viewBox="0 0 48 48"><path d="M11 10h26l3 32H8z" fill="#d9c58a"/><path d="M11 10h26v5H11z" fill="#0B857F"/><rect x="15" y="22" width="18" height="11" rx="3" fill="#fff" opacity=".9"/></svg>',
    basket:
      '<svg viewBox="0 0 48 48"><path d="M5 18h38l-4 22H9z" fill="#0B857F"/><path d="M15 18l5-9M33 18l-5-9" stroke="#07494F" stroke-width="3" stroke-linecap="round"/><rect x="16" y="22" width="16" height="9" rx="3" fill="#fff" opacity=".85"/></svg>',
  };
  function categoryArt(name) {
    const n = String(name || "").toLowerCase();
    if (/bever|drink|juice|water|soda|wine|malt/.test(n)) return ART.drink;
    if (/snack|biscuit|cookie|chip|sweet|candy|confection/.test(n))
      return ART.snack;
    if (/toilet|personal|beauty|cosmetic|hygiene|skin/.test(n)) return ART.care;
    if (/clean|detergent|laundry|soap/.test(n)) return ART.clean;
    if (/house|home|kitchen|accessor|utensil/.test(n)) return ART.home;
    if (/baby|kid|infant|child/.test(n)) return ART.baby;
    if (
      /food|grocer|grain|rice|oil|pasta|noodle|canned|staple|provision/.test(n)
    )
      return ART.food;
    return ART.basket;
  }
  function categoryCard(cat) {
    const a = document.createElement("a");
    a.className = "cat-card";
    a.href = "products.html?category=" + encodeURIComponent(cat.name);
    a.innerHTML =
      '<span class="cat-art">' +
      (cat.image
        ? '<img src="' + esc(cat.image) + '" alt="" loading="lazy" />'
        : categoryArt(cat.name)) +
      "</span><span>" +
      esc(cat.name) +
      "</span>";
    return a;
  }

  window.Store = {
    esc,
    getCart,
    saveCart,
    addToCart,
    showToast,
    productCard,
    fillGrid,
    skeletons,
    openQuickView,
    closeQuickView,
    categoryCard,
    discountPct,
    stockInfo,
  };
})();
