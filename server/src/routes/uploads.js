
import { Router } from "express";
import { v2 as cloudinary } from "cloudinary";
import { requireOwner } from "../middleware/auth.js";

const router = Router();

const getSignature = (folder, res) => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return res.status(503).json({
      message: "Cloudinary credentials are missing. Check server/.env.",
    });
  }

  try {
    const timestamp = Math.round(Date.now() / 1000);

    const signature = cloudinary.utils.api_sign_request(
      { timestamp, folder },
      apiSecret
    );

    return res.json({
      timestamp,
      folder,
      signature,
      apiKey,
      cloudName,
    });
  } catch (error) {
    console.error("Cloudinary signature error:", error.message);

    return res.status(500).json({
      message: "Could not generate Cloudinary upload signature.",
    });
  }
};

// Owner product image uploads
router.get("/signature", requireOwner, (req, res) => {
  return getSignature("victoria-creation", res);
});

// Public customer reference image uploads
router.get("/public-signature", (req, res) => {
  return getSignature(
    "victoria-creation/customer-references",
    res
  );
});

export default router;
