import jwt from "jsonwebtoken";
export function requireOwner(req, res, next) {
  const token = req.cookies?.vc_session;
  if (!token) return res.status(401).json({ message: "Please log in." });
  try {
    req.owner = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res
      .status(401)
      .json({ message: "Your session has expired. Please log in again." });
  }
}
