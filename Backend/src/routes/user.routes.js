import express from "express"
import { authMiddleware } from "../middleware/auth.middleware.js"
import {
  registerController,
  loginController,
  getmeController,
  logoutController,
  updateProfileController,
} from "../controller/user.controller.js"
import { rateLimit } from "express-rate-limit"
const authRouter = express.Router()

const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler(_req, res) {
    return res.status(429).json({
      success: false,
      message: "Registration limit reached. Try again later.",
    });
  },
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler(_req, res) {
    return res.status(429).json({
      success: false,
      message: "Too many sign-in attempts. Try again later.",
    });
  },
});

authRouter.post("/register" , registrationLimiter, registerController)

authRouter.post("/login" , loginLimiter, loginController)

authRouter.get("/getme" , authMiddleware ,getmeController)

authRouter.patch("/profile", authMiddleware, updateProfileController)

authRouter.post("/logout", logoutController)

export default authRouter