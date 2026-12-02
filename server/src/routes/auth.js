import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { requireOwner } from "../middleware/auth.js";
const router = Router();
const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === "true",
  sameSite: "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
});
router.post("/login", async (req, res) => {
  try {
    const email = String(req.body.email || "")
        .trim()
        .toLowerCase(),
      password = String(req.body.password || "");
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.passwordHash)))
      return res
        .status(401)
        .json({ message: "Email or password is incorrect." });
    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );
    res
      .cookie("vc_session", token, cookieOptions())
      .json({ user: { email: user.email, role: user.role } });
  } catch (e) {
    res.status(500).json({ message: "Unable to log in." });
  }
});
router.get("/me", requireOwner, (req, res) =>
  res.json({ user: { email: req.owner.email, role: req.owner.role } }),
);
router.post("/logout", (req, res) =>
  res
    .clearCookie("vc_session", {
      httpOnly: true,
      secure: process.env.COOKIE_SECURE === "true",
      sameSite: "lax",
      path: "/",
    })
    .json({ ok: true }),
);
export default router;
