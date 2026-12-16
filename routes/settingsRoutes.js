const express = require("express");
const router = express.Router();
const {
  getSettings,
  getHeroVideoSignature,
  saveHeroVideo,
  removeHeroVideo,
} = require("../controllers/settingsController");
const { protect } = require("../middleware/authMiddleware");
const { restrictTo } = require("../middleware/roleMiddleware");

router.get("/", getSettings); // public
router.get(
  "/hero-video/signature",
  protect,
  restrictTo("admin"),
  getHeroVideoSignature,
);
router.put("/hero-video", protect, restrictTo("admin"), saveHeroVideo);
router.delete("/hero-video", protect, restrictTo("admin"), removeHeroVideo);

module.exports = router;
