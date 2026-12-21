import asyncHandler from "../utils/asyncHandler.js";
import ErrorResponse from "../utils/errorResponse.js";
import LeaveBalance from "../models/leaveBalance.model.js";
import LeaveTransaction from "../models/leaveTransaction.model.js";
import LeaveRequest from "../models/leaveRequest.model.js";

export const getEmployeeLeaveBalance = asyncHandler(async (req, res, next) => {
  const employee = req.user;

  const balance = await LeaveBalance.findOne({
    employee: employee._id,
  }).populate("leaveType", "name annualAllocation");

  if (!balance) {
    // Return default balance if none exists
    return res.status(200).json({
      success: true,
      data: {
        employee: employee._id,
        leaveBalances: [],
      },
    });
  }

  res.status(200).json({
    success: true,
    data: balance,
  });
});

export const adjustLeaveBalance = asyncHandler(async (req, res, next) => {
  const { employeeId, leaveTypeId, amount, type, reason } = req.body;

  const balance = await LeaveBalance.findOneAndUpdate(
    { employee: employeeId, leaveType: leaveTypeId },
    { $inc: { currentBalance: type === "deduct" ? -amount : amount } },
    { new: true }
  );

  if (!balance) {
    return next(new ErrorResponse("Leave balance not found", 404));
  }

  // Create transaction record
  await LeaveTransaction.create({
    leaveBalance: balance._id,
    type,
    amount,
    description: reason,
  });

  res.status(200).json({
    success: true,
    data: balance,
  });
});

export const getLeaveBalanceHistory = asyncHandler(async (req, res, next) => {
  const { employeeId } = req.params;

  const transactions = await LeaveTransaction.find({
    leaveBalance: employeeId,
  })
    .populate("relatedRequest", "startDate endDate type status")
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: transactions.length,
    data: transactions,
  });
});