const { db } = require("../config/firebase");
const business = require("../config/business");
const { deleteImages } = require("../utils/imageCleanup");

// Homepage showcases: the admin can tick up to 8 products for each.
const MAX_SHOWCASE = 8;
const SHOWCASE_LABEL = { bestSeller: "Best Seller", newArrival: "New Arrival" };

// Returns an error message if adding one more product to `field` would pass the cap.
const showcaseFull = async (field, excludeId) => {
  const snap = await db.collection("products").where(field, "==", true).get();
  const count = snap.docs.filter((d) => d.id !== excludeId).length;
  return count >= MAX_SHOWCASE
    ? `Cannot have more than ${MAX_SHOWCASE} ${SHOWCASE_LABEL[field]} products. Untick one first.`
    : null;
};

const parseBoolean = (value) =>
  value === true || value === "true" || value === 1 || value === "1";

const addProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      category,
      brand,
      stock,
      images,
      whatsapp,
      bestSeller,
      newArrival,
      compareAtPrice,
    } = req.body;

    const isBest = parseBoolean(bestSeller);
    const isNew = parseBoolean(newArrival);

    if (!category) {
      return res.status(400).json({ message: "Category is required" });
    }
    if (isBest) {
      const msg = await showcaseFull("bestSeller");
      if (msg) return res.status(400).json({ message: msg });
    }
    if (isNew) {
      const msg = await showcaseFull("newArrival");
      if (msg) return res.status(400).json({ message: msg });
    }

    const productRef = await db.collection("products").add({
      name,
      description,
      price,
      category,
      brand,
      stock,
      images: images || [],
      whatsapp: whatsapp || business.whatsappNumber,
      bestSeller: isBest,
      newArrival: isNew,
      compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null,
      createdAt: new Date(),
    });

    res.status(201).json({
      message: "Product added successfully",
      id: productRef.id,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error adding product",
      error: error.message,
    });
  }
};

const toMillis = (v) => {
  if (!v) return 0;
  if (typeof v.toMillis === "function") return v.toMillis();
  if (typeof v._seconds === "number") return v._seconds * 1000;
  const t = new Date(v).getTime();
  return Number.isNaN(t) ? 0 : t;
};

// GET /api/products
// Optional query params (all backward compatible — with none of the new
// ones, the response is the same full list as before):
//   category, brand, bestSeller=true, newArrival=true, search
//   offers=true            only products with compareAtPrice > price
//   minPrice, maxPrice     price range
//   sort=newest|price-asc|price-desc|name-asc
//   limit, page            pagination (adds total/page/pages to response)
const getProducts = async (req, res) => {
  try {
    const {
      category,
      brand,
      search,
      bestSeller,
      newArrival,
      offers,
      minPrice,
      maxPrice,
      sort,
    } = req.query;

    let query = db.collection("products");
    if (category) query = query.where("category", "==", category);
    if (brand) query = query.where("brand", "==", brand);
    if (bestSeller === "true") query = query.where("bestSeller", "==", true);
    if (newArrival === "true") query = query.where("newArrival", "==", true);

    const snapshot = await query.get();
    let products = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

    if (search) {
      const q = String(search).toLowerCase();
      products = products.filter(
        (p) =>
          (p.name || "").toLowerCase().includes(q) ||
          (p.brand || "").toLowerCase().includes(q) ||
          (p.category || "").toLowerCase().includes(q) ||
          (p.description || "").toLowerCase().includes(q),
      );
    }
    if (offers === "true") {
      products = products.filter(
        (p) => Number(p.compareAtPrice) > Number(p.price),
      );
    }
    if (minPrice !== undefined && minPrice !== "" && !isNaN(minPrice)) {
      products = products.filter((p) => Number(p.price) >= Number(minPrice));
    }
    if (maxPrice !== undefined && maxPrice !== "" && !isNaN(maxPrice)) {
      products = products.filter((p) => Number(p.price) <= Number(maxPrice));
    }

    if (sort === "price-asc") products.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") products.sort((a, b) => b.price - a.price);
    else if (sort === "name-asc")
      products.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    else if (sort === "newest")
      products.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));

    const limit = parseInt(req.query.limit, 10);
    if (limit > 0) {
      const pageNum = Math.max(1, parseInt(req.query.page, 10) || 1);
      const total = products.length;
      const pages = Math.max(1, Math.ceil(total / limit));
      products = products.slice((pageNum - 1) * limit, pageNum * limit);
      return res.status(200).json({ products, total, page: pageNum, pages });
    }

    res.status(200).json({ products });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching products",
      error: error.message,
    });
  }
};

// GET /api/products/best-sellers?limit=8
// Ranks products by units actually sold in PAID orders. Returns an empty
// list until real sales exist — nothing is invented.
const getBestSellers = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 8, 24);
    const ordersSnap = await db
      .collection("orders")
      .where("paymentStatus", "==", "paid")
      .get();

    const sold = {};
    ordersSnap.docs.forEach((d) => {
      const o = d.data();
      if (o.productId)
        sold[o.productId] =
          (sold[o.productId] || 0) + (Number(o.quantity) || 0);
    });

    const topIds = Object.keys(sold)
      .sort((a, b) => sold[b] - sold[a])
      .slice(0, limit);

    const docs = await Promise.all(
      topIds.map((id) => db.collection("products").doc(id).get()),
    );
    const products = docs
      .filter((d) => d.exists)
      .map((d) => ({ id: d.id, ...d.data(), unitsSold: sold[d.id] }));

    res.status(200).json({ products });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching best sellers",
      error: error.message,
    });
  }
};

const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await db.collection("products").doc(id).get();

    if (!doc.exists) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    res.status(200).json({
      id: doc.id,
      ...doc.data(),
    });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching product",
      error: error.message,
    });
  }
};

const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };

    for (const f of ["bestSeller", "newArrival"]) {
      if (Object.prototype.hasOwnProperty.call(updates, f)) {
        updates[f] = parseBoolean(updates[f]);
      }
    }
    delete updates.featured;
    if (Object.prototype.hasOwnProperty.call(updates, "compareAtPrice")) {
      const c = Number(updates.compareAtPrice);
      updates.compareAtPrice = c > 0 ? c : null;
    }

    const doc = await db.collection("products").doc(id).get();

    if (!doc.exists) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    for (const f of ["bestSeller", "newArrival"]) {
      if (updates[f] === true && doc.data()[f] !== true) {
        const msg = await showcaseFull(f, id);
        if (msg) return res.status(400).json({ message: msg });
      }
    }

    await db.collection("products").doc(id).update(updates);

    // Photos that were replaced are no longer needed: free them in Cloudinary.
    if (Array.isArray(updates.images)) {
      const kept = new Set(updates.images);
      await deleteImages((doc.data().images || []).filter((u) => !kept.has(u)));
    }

    res.status(200).json({
      message: "Product updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Error updating product",
      error: error.message,
    });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const doc = await db.collection("products").doc(id).get();

    if (!doc.exists) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    await db.collection("products").doc(id).delete();
    await deleteImages(doc.data().images);

    res.status(200).json({
      message: "Product deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Error deleting product",
      error: error.message,
    });
  }
};

module.exports = {
  addProduct,
  getProducts,
  getBestSellers,
  getProductById,
  updateProduct,
  deleteProduct,
};
