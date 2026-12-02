import { Router } from "express";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { requireOwner } from "../middleware/auth.js";
import { sendOrderEmail } from "../utils/mailer.js";
const router = Router();
router.post("/", async (req, res) => {
  try {
    const {
      customer,
      productId,
      productTitle,
      productImage,
      quotedPrice,
      customization,
      referenceImage,
      referencePublicId,
    } = req.body;
    if (
      !customer?.name ||
      !customer?.phone ||
      !customer?.email ||
      !customer?.address ||
      !productTitle
    )
      return res.status(400).json({
        message: "Please complete all required customer and order details.",
      });
    let product = null;
    if (productId) product = await Product.findById(productId);
    const order = await Order.create({
      customer,
      product: product?._id || null,
      productTitle: product?.title || productTitle,
      productImage: product?.image || productImage || "",
      quotedPrice: Number(product?.price ?? quotedPrice ?? 0),
      customization,
      referenceImage,
      referencePublicId,
    });
    let emailSent = false,
      emailWarning = "";
    try {
      await sendOrderEmail(order);
      emailSent = true;
    } catch (e) {
      emailWarning = e.message;
      console.error("Order email failed:", e.message);
    }
    res.status(201).json({
      message: "Your order has been received.",
      orderNumber: order.orderNumber,
      emailSent,
      emailWarning,
    });
  } catch (e) {
    res
      .status(500)
      .json({ message: "We could not submit your order. Please try again." });
  }
});
router.get("/", requireOwner, async (req, res) => {
  try {
    res.json(
      await Order.find()
        .populate("product", "title image")
        .sort({ createdAt: -1 }),
    );
  } catch {
    res.status(500).json({ message: "Could not load orders." });
  }
});
router.patch("/:id", requireOwner, async (req, res) => {
  try {
    const allowed = {};
    for (const k of ["status", "amountReceived", "notes"])
      if (req.body[k] !== undefined) allowed[k] = req.body[k];
    const o = await Order.findByIdAndUpdate(req.params.id, allowed, {
      new: true,
      runValidators: true,
    });
    if (!o) return res.status(404).json({ message: "Order not found." });
    res.json(o);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});
router.delete("/:id", requireOwner, async (req, res) => {
  try {
    const o = await Order.findByIdAndDelete(req.params.id);
    if (!o) return res.status(404).json({ message: "Order not found." });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ message: "Could not delete order." });
  }
});
router.get("/stats/summary", requireOwner, async (req, res) => {
  try {
    const [
      totalOrders,
      pendingOrders,
      completedOrders,
      deliveredOrders,
      earnings,
    ] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ status: { $in: ["Pending", "In Progress"] } }),
      Order.countDocuments({ status: "Completed" }),
      Order.countDocuments({ status: "Delivered" }),
      Order.aggregate([
        { $group: { _id: null, total: { $sum: "$amountReceived" } } },
      ]),
    ]);
    res.json({
      totalOrders,
      pendingOrders,
      completedOrders,
      deliveredOrders,
      totalEarnings: earnings[0]?.total || 0,
    });
  } catch {
    res.status(500).json({ message: "Could not load dashboard stats." });
  }
});
export default router;
