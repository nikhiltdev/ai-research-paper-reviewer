import userModel from "../model/user.model.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import {
  validateLoginInput,
  validateRegistrationInput,
} from "../utils/validation.js";

dotenv.config();

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function getAuthCookieOptions() {
  const isProduction = process.env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
    maxAge: SESSION_DURATION_MS,
  };
}

function setAuthCookie(res, userId) {
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
  res.cookie("token", token, getAuthCookieOptions());
}

function clearAuthCookie(res) {
  const { maxAge, ...options } = getAuthCookieOptions();
  res.clearCookie("token", options);
}

export async function registerController(req, res) {
  const input = validateRegistrationInput(req.body);
  if (!input) {
    return res.status(400).json({
      success: false,
      message:
        "Provide a name (2-100 characters), a valid email, and a password (8-128 characters).",
    });
  }

  try {
    const hashedPassword = await bcrypt.hash(input.password, 10);
    const user = await userModel.create({
      fullname: input.fullname,
      email: input.email,
      password: hashedPassword,
    });

    setAuthCookie(res, user._id.toString());

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      user: {
        _id: user._id,
        fullname: user.fullname,
        email: user.email,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email could not be created.",
      });
    }

    console.error(
      "Registration error:",
      error.name || "Error",
      error.code,
    );
    return res.status(500).json({
      success: false,
      message: "Unable to create account",
    });
  }
}

export async function loginController(req, res) {
  try {
    const input = validateLoginInput(req.body);
    if (!input) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid email and password.",
      });
    }

    const userRecord = await userModel
      .findOne({ email: input.email })
      .select("+password");

    if (!userRecord) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const isPasswordCorrect = await bcrypt.compare(
      input.password,
      userRecord.password
    );

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    setAuthCookie(res, userRecord._id.toString());

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: {
        _id: userRecord._id,
        fullname: userRecord.fullname,
        email: userRecord.email,
      },
    });
  } catch (error) {
    console.error("Login error:", error.name || "Error", error.code);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}


export async function getmeController(req, res) {
  try {
    // Get user ID from authMiddleware
    const user = await userModel
      .findById(req.user.id)
      .select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User fetched successfully",
      user,
    });
  } catch (error) {
    console.error("Get me error:", error.name || "Error", error.code);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

export async function updateProfileController(req, res) {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const allowedFields = Object.keys(body).filter((key) => key !== "fullname");
  const fullname =
    typeof body.fullname === "string" ? body.fullname.trim() : "";

  if (
    allowedFields.length > 0 ||
    fullname.length < 2 ||
    fullname.length > 100
  ) {
    return res.status(400).json({
      success: false,
      message: "Only a full name of 2-100 characters can be updated.",
    });
  }

  try {
    const user = await userModel
      .findByIdAndUpdate(
        req.user.id,
        { $set: { fullname } },
        { new: true, runValidators: true },
      )
      .select("fullname email");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: {
        _id: user._id,
        fullname: user.fullname,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Profile update error:", error.name || "Error", error.code);
    return res.status(500).json({
      success: false,
      message: "Unable to update profile.",
    });
  }
}

export function logoutController(req, res) {
  clearAuthCookie(res);

  return res.status(200).json({
    success: true,
    message: "Logout successful",
  });
}
