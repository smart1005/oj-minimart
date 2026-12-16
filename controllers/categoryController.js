const { db } = require("../config/firebase");
const { deleteImages } = require("../utils/imageCleanup");

const addCategory = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Category name is required" });
    }

    const normalizedName = name.trim();

    // Prevent duplicate categories (case-insensitive check)
    const existing = await db.collection("categories").get();
    const duplicate = existing.docs.find(
      (doc) => doc.data().name.toLowerCase() === normalizedName.toLowerCase(),
    );

    if (duplicate) {
      return res.status(400).json({ message: "Category already exists" });
    }

    const categoryRef = await db.collection("categories").add({
      name: normalizedName,
      createdAt: new Date(),
    });

    res.status(201).json({
      message: "Category added successfully",
      id: categoryRef.id,
      name: normalizedName,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error adding category",
      error: error.message,
    });
  }
};

const getCategories = async (req, res) => {
  try {
    const snapshot = await db
      .collection("categories")
      .orderBy("createdAt", "desc")
      .get();
    const categories = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    res.status(200).json({ categories });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching categories",
      error: error.message,
    });
  }
};

// Firestore batches hold at most 500 writes; stay below that.
const commitInChunks = async (docs, applyFn) => {
  for (let i = 0; i < docs.length; i += 400) {
    const batch = db.batch();
    docs.slice(i, i + 400).forEach((d) => applyFn(batch, d));
    await batch.commit();
  }
};

// PUT /api/categories/:id  { name } — renames the category AND moves its products to the new name
const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const newName = (req.body.name || "").trim();
    if (!newName) {
      return res.status(400).json({ message: "Category name is required" });
    }

    const ref = db.collection("categories").doc(id);
    const doc = await ref.get();
    if (!doc.exists) {
      return res.status(404).json({ message: "Category not found" });
    }
    const oldName = doc.data().name;

    const all = await db.collection("categories").get();
    const duplicate = all.docs.find(
      (d) =>
        d.id !== id && d.data().name.toLowerCase() === newName.toLowerCase(),
    );
    if (duplicate) {
      return res.status(400).json({ message: "Category already exists" });
    }

    const products = await db
      .collection("products")
      .where("category", "==", oldName)
      .get();
    await commitInChunks(products.docs, (batch, d) =>
      batch.update(d.ref, { category: newName }),
    );
    await ref.update({ name: newName });

    res
      .status(200)
      .json({
        message: "Category renamed",
        name: newName,
        productsUpdated: products.size,
      });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error renaming category", error: error.message });
  }
};

// DELETE /api/categories/:id — also deletes every product in the category
const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const doc = await db.collection("categories").doc(id).get();

    if (!doc.exists) {
      return res.status(404).json({ message: "Category not found" });
    }

    const products = await db
      .collection("products")
      .where("category", "==", doc.data().name)
      .get();
    await commitInChunks(products.docs, (batch, d) => batch.delete(d.ref));
    await db.collection("categories").doc(id).delete();
    await deleteImages(products.docs.flatMap((d) => d.data().images || []));

    res.status(200).json({
      message: "Category deleted successfully",
      productsDeleted: products.size,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error deleting category",
      error: error.message,
    });
  }
};

module.exports = { addCategory, getCategories, updateCategory, deleteCategory };
