
import jwt from "jsonwebtoken";

export async function authMiddleware(req, res, next) {
  try {
    // 1. Get token from cookie
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({
        message: "Unauthorized! Please login first.",
      });
    }

    // 2. Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Attach user ID to request
    req.user = { id: decoded.id };

    // 4. Allow next middleware/controller
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token. Please login again.",
    });
  }
}
