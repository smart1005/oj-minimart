const { db } = require("../config/firebase");

// Every order is a list of items. Older orders stored a single product
// (productId/productName/quantity), so this reads both shapes.
const itemsOf = (o) =>
  Array.isArray(o.items) && o.items.length
    ? o.items
    : o.productId
      ? [{ productId: o.productId, name: o.productName, quantity: o.quantity }]
      : [];

// CREATE ORDER — customer places ONE order containing every cart item
const createOrder = async (req, res) => {
  try {
    const {
      items,
      productId, // legacy single-product shape still accepted
      quantity,
      customerName,
      customerEmail,
      customerAddress,
      customerPhone,
      customerCity,
      customerState,
      paymentMethod,
    } = req.body;
    const customer = req.user.uid; // from authMiddleware

    const rawItems =
      Array.isArray(items) && items.length ? items : [{ productId, quantity }];

    // Merge duplicate products and validate quantities
    const wanted = {};
    for (const it of rawItems) {
      const qty = Number(it.quantity);
      if (!it.productId || !Number.isInteger(qty) || qty < 1) {
        return res
          .status(400)
          .json({ message: "Missing required order fields" });
      }
      wanted[it.productId] = (wanted[it.productId] || 0) + qty;
    }

    if (
      !customerName ||
      !customerEmail ||
      !customerAddress ||
      !customerPhone ||
      !customerCity ||
      !customerState
    ) {
      return res.status(400).json({ message: "Missing required order fields" });
    }

    const METHODS = ["pay_on_delivery", "bank_transfer", "card"];
    const method = METHODS.includes(paymentMethod) ? paymentMethod : "card";

    const order = await db.runTransaction(async (transaction) => {
      const ids = Object.keys(wanted);
      const refs = ids.map((id) => db.collection("products").doc(id));
      // all reads first, then all writes
      const docs = await Promise.all(refs.map((r) => transaction.get(r)));

      const orderItems = [];
      let totalPrice = 0;
      docs.forEach((d, i) => {
        if (!d.exists) throw new Error("Product not found");
        const p = d.data();
        const qty = wanted[ids[i]];
        if (Number(p.stock) < qty) {
          const err = new Error("Insufficient stock");
          err.productName = p.name;
          throw err;
        }
        orderItems.push({
          productId: ids[i],
          name: p.name,
          price: p.price,
          image: (p.images && p.images[0]) || "",
          quantity: qty,
        });
        totalPrice += p.price * qty;
      });

      docs.forEach((d, i) =>
        transaction.update(refs[i], {
          stock: Number(d.data().stock) - wanted[ids[i]],
        }),
      );

      const orderRef = db.collection("orders").doc();
      const newOrder = {
        items: orderItems,
        productName: orderItems
          .map((i) => `${i.name} × ${i.quantity}`)
          .join(", "),
        quantity: orderItems.reduce((n, i) => n + i.quantity, 0),
        customer,
        customerName,
        customerEmail,
        customerAddress,
        customerPhone,
        customerCity,
        customerState,
        totalPrice,
        status: "pending",
        paymentStatus: "unpaid",
        paymentMethod: method,
        createdAt: new Date().toISOString(),
      };

      transaction.set(orderRef, newOrder);

      return { id: orderRef.id, ...newOrder };
    });

    res.status(201).json({
      message: "Order created successfully",
      order,
    });
  } catch (error) {
    // Turn the known failures into messages a customer can act on
    let message = "Error creating order";
    if (error.message === "Product not found") {
      message =
        "One of the items in your cart is no longer available. Please remove it from your cart and try again.";
    } else if (error.message === "Insufficient stock") {
      message = `Sorry, there isn't enough stock left for ${error.productName || "one of the items in your cart"}.`;
    }
    console.error("createOrder failed:", error);
    res.status(400).json({ message, error: error.message });
  }
};

// GET ALL ORDERS — admin only
const getAllOrders = async (req, res) => {
  try {
    const snapshot = await db.collection("orders").get();
    const orders = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    res.status(200).json({ orders });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error fetching orders", error: error.message });
  }
};

// GET MY ORDERS — customer sees their own orders
const getMyOrders = async (req, res) => {
  try {
    const customer = req.user.uid;
    const snapshot = await db
      .collection("orders")
      .where("customer", "==", customer)
      .get();
    const orders = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    res.status(200).json({ orders });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error fetching your orders", error: error.message });
  }
};

// GET ONE ORDER — only the order's owner or an admin/superadmin may view it
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const orderDoc = await db.collection("orders").doc(id).get();

    if (!orderDoc.exists) {
      return res.status(404).json({ message: "Order not found" });
    }

    const order = orderDoc.data();

    const userDoc = await db.collection("users").doc(req.user.uid).get();
    const role = userDoc.exists ? userDoc.data().role : null;
    const isOwner = order.customer === req.user.uid;
    const isAdmin = role === "admin" || role === "superadmin";

    if (!isOwner && !isAdmin) {
      return res
        .status(403)
        .json({ message: "Access denied. Not your order." });
    }

    res.status(200).json({ id: orderDoc.id, ...order });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error fetching order", error: error.message });
  }
};

// UPDATE ORDER STATUS — admin only
const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = [
      "pending",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
    ];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const orderRef = db.collection("orders").doc(id);
    const orderDoc = await orderRef.get();

    if (!orderDoc.exists) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Cancelling puts the stock back; a cancelled order can't be reopened.
    await db.runTransaction(async (t) => {
      const snap = await t.get(orderRef);
      const cur = snap.data();
      if (cur.status === "cancelled" && status !== "cancelled") {
        throw new Error("REOPEN");
      }
      const restock = [];
      if (status === "cancelled" && cur.status !== "cancelled") {
        for (const it of itemsOf(cur)) {
          const ref = db.collection("products").doc(it.productId);
          restock.push({
            ref,
            snap: await t.get(ref),
            qty: Number(it.quantity) || 0,
          });
        }
      }
      restock.forEach(({ ref, snap: ps, qty }) => {
        if (ps.exists)
          t.update(ref, { stock: (Number(ps.data().stock) || 0) + qty });
      });
      t.update(orderRef, { status });
    });

    res.status(200).json({ message: "Order status updated", status });
  } catch (error) {
    if (error.message === "REOPEN") {
      return res
        .status(400)
        .json({ message: "A cancelled order can't be reopened." });
    }
    res
      .status(500)
      .json({ message: "Error updating order status", error: error.message });
  }
};

// UPDATE PAYMENT STATUS — admin marks an order paid/unpaid (pay on delivery, bank transfer)
const updateOrderPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentStatus } = req.body;
    if (!["paid", "unpaid"].includes(paymentStatus)) {
      return res.status(400).json({ message: "Invalid payment status" });
    }
    const orderRef = db.collection("orders").doc(id);
    const orderDoc = await orderRef.get();
    if (!orderDoc.exists) {
      return res.status(404).json({ message: "Order not found" });
    }
    await orderRef.update({ paymentStatus });
    res.status(200).json({ message: "Payment status updated", paymentStatus });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error updating payment status", error: error.message });
  }
};

module.exports = {
  updateOrderPayment,
  createOrder,
  getAllOrders,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
};
