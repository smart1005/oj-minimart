// One-time tidy-up: finds photos in the Cloudinary upload folder that no
// product uses any more (left over from before automatic cleanup existed).
//
//   node scripts/cleanup-orphan-images.js            -> only LISTS them (safe)
//   node scripts/cleanup-orphan-images.js --delete   -> deletes them
//
// Run it from the project root so it can read your .env file.

require("dotenv").config();
const cloudinary = require("cloudinary").v2;
const { db } = require("../config/firebase");
const business = require("../config/business");
const { publicIdFromUrl } = require("../utils/imageCleanup");

(async () => {
  const doDelete = process.argv.includes("--delete");

  const products = await db.collection("products").get();
  const used = new Set();
  products.docs.forEach((d) =>
    (d.data().images || []).forEach((u) => {
      const id = publicIdFromUrl(u);
      if (id) used.add(id);
    }),
  );

  const orphans = [];
  let cursor;
  do {
    const page = await cloudinary.api.resources({
      type: "upload",
      resource_type: "image",
      prefix: `${business.cloudinaryFolder}/`,
      max_results: 500,
      next_cursor: cursor,
    });
    page.resources.forEach((r) => {
      if (!used.has(r.public_id)) orphans.push(r.public_id);
    });
    cursor = page.next_cursor;
  } while (cursor);

  console.log(`${used.size} photo(s) in use, ${orphans.length} unused.`);
  orphans.forEach((id) => console.log("  unused:", id));

  if (doDelete && orphans.length) {
    for (let i = 0; i < orphans.length; i += 100) {
      await cloudinary.api.delete_resources(orphans.slice(i, i + 100));
    }
    console.log("Deleted", orphans.length, "unused photo(s).");
  } else if (orphans.length) {
    console.log("Nothing deleted. Run again with --delete to remove them.");
  }
  process.exit(0);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
