import asyncHandler from "../utils/asyncHandler.js";
import ErrorResponse from "../utils/errorResponse.js";
import User from "../models/user.model.js";
import sendEmail from "../utils/email.js";
import crypto from "crypto";

// @desc    Register employee (admin only)
// @route   POST /api/auth/register
// @access  Private/Admin
export const registerEmployee = asyncHandler(async (req, res, next) => {
  const { name, email, password, role, manager, department } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new ErrorResponse("Email already registered", 400));
  }

  // Create user
  const user = await User.create({
    name,
    email,
    password,
    role: role || "employee",
    manager,
    department,
  });

  // Generate token
  const token = user.getSignedJwtToken();

  res.status(201).json({
    success: true,
    token,
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
});

// @desc    Login employee
// @route   POST /api/auth/login
// @access  Public
export const loginEmployee = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  // Validate email & password
  if (!email || !password) {
    return next(new ErrorResponse("Please provide email and password", 400));
  }

  // Check if user exists
  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    return next(new ErrorResponse("Invalid credentials", 401));
  }

  // Check if password matches
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return next(new ErrorResponse("Invalid credentials", 401));
  }

  // Check if account is locked
  if (user.lockedUntil && user.lockedUntil > Date.now()) {
    return next(
      new ErrorResponse(
        "Account locked due to too many failed attempts",
        423
      )
    );
  }

  // Generate token
  const token = user.getSignedJwtToken();

  // Update last login
  user.lastLogin = Date.now();
  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    token,
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
    },
  });
});

// @desc    Get current logged-in user
// @route   GET /api/auth/me
// @access  Private
export const getCurrentUser = asyncHandler(async (req, res, next) => {
  res.status(200).json({
    success: true,
    data: req.user,
  });
});

// @desc    Logout employee
// @route   POST /api/auth/logout
// @access  Private
export const logoutEmployee = asyncHandler(async (req, res, next) => {
  // In a real implementation, we would invalidate the token
  // For now, just send success
  res.status(200).json({
    success: true,
    data: {},
  });
});

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = asyncHandler(async (req, res, next) => {
  const { email } = req.body;

  // Get user by email
  const user = await User.findOne({ email });
  if (!user) {
    return next(new ErrorResponse("Email not found", 404));
  }

  // Get reset token
  const resetToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  // Create reset URL
  const resetUrl = `${req.protocol}://${req.get(
    "host"
  )}/api/auth/reset-password/${resetToken}`;

  // Send email (in production, use proper email service)
  const message = `You are receiving this email because you (or someone else) has requested a password reset. Please use the link below to reset your password: \n\n${resetUrl}\n\nThis reset link is valid for 10 minutes.`;

  try {
    await sendEmail({
      email: user.email,
      subject: "PTO Manager - Password Reset Request",
      message,
    });

    res.status(200).json({
      success: true,
      data: "Email sent with password reset instructions",
    });
  } catch (err) {
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save({ validateBeforeSave: false });

    return next(
      new ErrorResponse("Email could not be sent", 500)
    );
  }
});

// @desc    Reset password
// @route   POST /api/auth/reset-password/:token
// @access  Public
export const resetPassword = asyncHandler(async (req, res, next) => {
  // Get reset token from params
  const { token } = req.params;

  // Hash token and reset password
  const hashedToken = crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");

  // Find user with password reset token
  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  });

  if (!user) {
    return next(new ErrorResponse("Token is invalid or has expired", 400));
  }

  // Set new password
  user.password = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  // Generate new token
  const newToken = user.getSignedJwtToken();

  res.status(200).json({
    success: true,
    token: newToken,
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
    },
  });
});