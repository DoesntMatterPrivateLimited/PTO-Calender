import asyncHandler from "../utils/asyncHandler.js";
import ErrorResponse from "../utils/errorResponse.js";
import LeaveRequest from "../models/leaveRequest.model.js";
import LeaveBalance from "../models/leaveBalance.model.js";
import LeaveType from "../models/leaveType.model.js";
import User from "../models/user.model.js";
import Holiday from "../models/holiday.model.js";

export const createLeaveRequest = asyncHandler(async (req, res, next) => {
  const { startDate, endDate, leaveType, type, reason, handoverNotes } = req.body;
  const employee = req.user;

  const leaveTypeObj = await LeaveType.findById(leaveType);
  if (!leaveTypeObj) {
    return next(new ErrorResponse("Invalid leave type", 400));
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  let daysRequested = 0;
  let current = new Date(start);

  while (current <= end) {
    const day = current.getDay();
    if (day !== 0 && day !== 6) {
      daysRequested++;
    }
    current.setDate(current.getDate() + 1);
  }

  const holidays = await Holiday.find({
    date: { $gte: start, $lte: end },
    isActive: true,
  });
  const holidayCount = holidays.length;
  const finalDaysRequested = daysRequested - holidayCount;

  const leaveBalance = await LeaveBalance.findOne({
    employee: employee._id,
    leaveType: leaveType,
  });

  if (!leaveBalance) {
    return next(
      new ErrorResponse("No leave balance found for this leave type", 400)
    );
  }

  if (leaveBalance.currentBalance < finalDaysRequested) {
    return next(
      new ErrorResponse(
        `Insufficient balance. Available: ${leaveBalance.currentBalance}, Required: ${finalDaysRequested}`,
        400
      )
    );
  }

  const overlappingRequests = await LeaveRequest.find({
    employee: employee._id,
    status: "approved",
    $or: [
      { startDate: { $gte: start, $lte: end } },
      { endDate: { $gte: start, $lte: end } },
      { startDate: { $lte: start, endDate: $gte: end } },
    ],
  });

  if (overlappingRequests.length > 0) {
    return next(new ErrorResponse("Overlapping approved leave request found", 400));
  }

  const leaveRequest = await LeaveRequest.create({
    employee: employee._id,
    leaveType,
    startDate,
    endDate,
    type,
    reason,
    handoverNotes,
    daysRequested: finalDaysRequested,
  });

  await LeaveBalance.updateOne(
    { employee: employee._id, leaveType: leaveType },
    { $inc: { currentBalance: -finalDaysRequested, usedThisYear: finalDaysRequested } }
  );

  await LeaveTransaction.create({
    leaveBalance: leaveBalance._id,
    type: "debit",
    amount: finalDaysRequested,
    description: `Leave request ${leaveRequest._id} - ${reason || "No reason provided"}`,
    relatedRequest: leaveRequest._id,
  });

  res.status(201).json({
    success: true,
    data: leaveRequest,
  });
});