// utils/imageCleanup.js — removes product photos from Cloudinary when they
// are no longer used. It never throws: a failed cleanup must not break the
// product/category action the admin just did.

const cloudinary = require("cloudinary").v2;
const business = require("../config/business");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// https://res.cloudinary.com/<cloud>/image/upload/v123/oj-minimart/abc.jpg -> "oj-minimart/abc"
// Only photos inside OUR upload folder are ever touched.
const publicIdFromUrl = (url) => {
  if (typeof url !== "string") return null;
  const m = url.match(
    /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i,
  );
  if (!m) return null;
  const id = decodeURIComponent(m[1]);
  return id.startsWith(`${business.cloudinaryFolder}/`) ? id : null;
};

const deleteImages = async (urls) => {
  const ids = [...new Set((urls || []).map(publicIdFromUrl).filter(Boolean))];
  const results = await Promise.allSettled(
    ids.map((id) =>
      cloudinary.uploader.destroy(id, { resource_type: "image" }),
    ),
  );
  results.forEach((r, i) => {
    if (r.status === "rejected") {
      console.error(
        "Cloudinary cleanup failed for",
        ids[i],
        r.reason && r.reason.message,
      );
    }
  });
  return ids.length;
};

module.exports = { deleteImages, publicIdFromUrl };
