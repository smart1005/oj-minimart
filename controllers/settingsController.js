// settingsController.js — store-wide settings editable from the admin panel.
// Currently: the optional hero background video (hosted on Cloudinary).
//
// Flow (the video never passes through this server — files are too big):
//   1. Admin page asks GET /api/settings/hero-video/signature
//   2. Browser uploads the file straight to Cloudinary with that signature
//   3. Browser tells us the result: PUT /api/settings/hero-video
//   4. Public site reads GET /api/settings and plays the video if present.

const cloudinary = require("cloudinary").v2;
const { FieldValue } = require("firebase-admin/firestore");
const { db } = require("../config/firebase");
const business = require("../config/business");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const settingsDoc = () => db.collection("settings").doc("site");
const VIDEO_FOLDER = `${business.cloudinaryFolder}/hero-video`;

// PUBLIC — only what the storefront needs.
const getSettings = async (req, res) => {
  try {
    const snap = await settingsDoc().get();
    const data = snap.exists ? snap.data() : {};
    res.set("Cache-Control", "public, max-age=60");
    res.status(200).json({
      heroVideoUrl: data.heroVideoUrl || null,
      heroVideoPoster: data.heroVideoPoster || null,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error fetching settings", error: error.message });
  }
};

// ADMIN — signed parameters so the browser can upload directly to Cloudinary.
const getHeroVideoSignature = (req, res) => {
  try {
    const timestamp = Math.round(Date.now() / 1000);
    const params = { folder: VIDEO_FOLDER, timestamp };
    const signature = cloudinary.utils.api_sign_request(
      params,
      process.env.CLOUDINARY_API_SECRET,
    );
    res.status(200).json({
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY,
      folder: VIDEO_FOLDER,
      timestamp,
      signature,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Could not prepare upload", error: error.message });
  }
};

// ADMIN — save the video the browser just uploaded.
const saveHeroVideo = async (req, res) => {
  try {
    const { url, publicId } = req.body;
    const prefix = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/video/upload/`;

    if (!url || !publicId || !String(url).startsWith(prefix)) {
      return res.status(400).json({ message: "Invalid video details" });
    }

    // Delivery URL: auto quality, capped at 1920px wide. Poster = first frame.
    const videoUrl = url.replace("/upload/", "/upload/q_auto,w_1920,c_limit/");
    const posterUrl = url
      .replace("/upload/", "/upload/so_0,q_auto,w_1280,c_limit/")
      .replace(/\.[a-z0-9]+$/i, ".jpg");

    // Replace any previous video (and free its storage).
    const prev = await settingsDoc().get();
    const prevId = prev.exists ? prev.data().heroVideoPublicId : null;
    if (prevId && prevId !== publicId) {
      cloudinary.uploader
        .destroy(prevId, { resource_type: "video" })
        .catch(() => {});
    }

    await settingsDoc().set(
      {
        heroVideoUrl: videoUrl,
        heroVideoPoster: posterUrl,
        heroVideoPublicId: publicId,
        updatedAt: new Date(),
      },
      { merge: true },
    );

    res
      .status(200)
      .json({
        message: "Hero video saved",
        heroVideoUrl: videoUrl,
        heroVideoPoster: posterUrl,
      });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error saving hero video", error: error.message });
  }
};

// ADMIN — remove the video; the homepage goes back to the galaxy only.
const removeHeroVideo = async (req, res) => {
  try {
    const snap = await settingsDoc().get();
    const publicId = snap.exists ? snap.data().heroVideoPublicId : null;

    if (publicId) {
      await cloudinary.uploader
        .destroy(publicId, { resource_type: "video" })
        .catch(() => {});
    }

    await settingsDoc().set(
      {
        heroVideoUrl: FieldValue.delete(),
        heroVideoPoster: FieldValue.delete(),
        heroVideoPublicId: FieldValue.delete(),
        updatedAt: new Date(),
      },
      { merge: true },
    );

    res.status(200).json({ message: "Hero video removed" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error removing hero video", error: error.message });
  }
};

module.exports = {
  getSettings,
  getHeroVideoSignature,
  saveHeroVideo,
  removeHeroVideo,
};
