import { Router } from "express";
import Product from "../models/Product.js";
import { requireOwner } from "../middleware/auth.js";
import { v2 as cloudinary } from "cloudinary";
const router = Router();
router.get("/", async (req, res) => {
  try {
    res.json(await Product.find().sort({ createdAt: -1 }));
  } catch {
    res.status(500).json({ message: "Could not load products." });
  }
});
router.post("/", requireOwner, async (req, res) => {
  try {
    const p = await Product.create(req.body);
    res.status(201).json(p);
  } catch (e) {
    res.status(400).json({ message: e.message || "Could not create product." });
  }
});
router.put("/:id", requireOwner, async (req, res) => {
  try {
    const p = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!p) return res.status(404).json({ message: "Product not found." });
    res.json(p);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});
router.delete("/:id", requireOwner, async (req, res) => {
  try {
    const p = await Product.findByIdAndDelete(req.params.id);
    if (!p) return res.status(404).json({ message: "Product not found." });
    if (p.publicId && process.env.CLOUDINARY_CLOUD_NAME)
      await cloudinary.uploader.destroy(p.publicId).catch(() => {});
    res.json({ ok: true });
  } catch {
    res.status(500).json({ message: "Could not delete product." });
  }
});
export default router;
