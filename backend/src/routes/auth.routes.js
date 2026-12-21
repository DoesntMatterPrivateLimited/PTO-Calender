import express from "express";
import {
  registerEmployee,
  loginEmployee,
  logoutEmployee,
  forgotPassword,
  resetPassword,
  getCurrentUser,
  updatePassword,
} from "../controllers/auth.controller.js";

const router = express.Router();

// Public routes
router.post("/register", registerEmployee); // Admin only
router.post("/login", loginEmployee);
router.get("/me", getCurrentUser);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);

// Protected routes - require authentication
router.post("/logout", logoutEmployee);
router.patch("/update-password", updatePassword);

export default router;