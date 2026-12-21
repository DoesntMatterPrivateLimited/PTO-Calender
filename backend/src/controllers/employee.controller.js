import asyncHandler from "../utils/asyncHandler.js";
import ErrorResponse from "../utils/errorResponse.js";
import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import Department from "../models/department.model.js";
import LeaveType from "../models/leaveType.model.js";

export const getAllEmployees = asyncHandler(async (req, res, next) => {
  const users = await User.find({ role: "employee" })
    .select("-password -salt -passwordResetToken -passwordResetExpires")
    .populate("department", "name")
    .populate("manager", "name email");

  res.status(200).json({
    success: true,
    count: users.length,
    data: users,
  });
});

export const getEmployeeById = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const user = await User.findById(id)
    .select("-password -salt -passwordResetToken -passwordResetExpires")
    .populate("department", "name")
    .populate("manager", "name email");

  if (!user) {
    return next(new ErrorResponse("User not found", 404));
  }

  res.status(200).json({
    success: true,
    data: user,
  });
});

export const createEmployee = asyncHandler(async (req, res, next) => {
  const { name, email, password, role, department, manager, ...otherFields } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new ErrorResponse("Email already registered", 400));
  }

  // Hash password
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    role: role || "employee",
    department,
    manager,
    ...otherFields,
  });

  // Create default leave balances for each leave type
  const leaveTypes = await LeaveType.find({ isActive: true });
  for (const leaveType of leaveTypes) {
    await LeaveBalance.create({
      employee: user._id,
      leaveType: leaveType._id,
      currentBalance: leaveType.annualAllocation || 0,
    });
  }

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

export const updateEmployee = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const updates = req.body;

  // Remove sensitive fields from updates
  if (updates.password) {
    const salt = await bcrypt.genSalt(10);
    updates.password = await bcrypt.hash(updates.password, salt);
  }

  const user = await User.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  }).select("-password -salt -passwordResetToken -passwordResetExpires");

  if (!user) {
    return next(new ErrorResponse("User not found", 404));
  }

  res.status(200).json({
    success: true,
    data: user,
  });
});

export const deactivateEmployee = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const user = await User.findByIdAndUpdate(id, { isActive: false }, { new: true });

  if (!user) {
    return next(new ErrorResponse("User not found", 404));
  }

  res.status(200).json({
    success: true,
    data: { deactivated: true },
  });
});

export const assignManager = asyncHandler(async (req, res, next) => {
  const { employeeId, managerId } = req.body;

  const employee = await User.findByIdAndUpdate(
    employeeId,
    { manager: managerId },
    { new: true }
  ).select("-password -salt -passwordResetToken -passwordResetExpires");

  if (!employee) {
    return next(new ErrorResponse("Employee not found", 404));
  }

  res.status(200).json({
    success: true,
    data: employee,
  });
});