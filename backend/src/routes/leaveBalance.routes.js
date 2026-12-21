import express from "express";
import {
  getEmployeeLeaveBalance,
  adjustLeaveBalance,
  getLeaveBalanceHistory,
} from "../controllers/leaveBalance.controller.js";

const router = express.Router();

// Employee routes
router.get("/my-balance", getEmployeeLeaveBalance); // Get own balance

// Admin/Manager routes
router.get("/:employeeId", getEmployeeLeaveBalance); // Get employee balance
router.patch("/adjust", adjustLeaveBalance); // Adjust balance (admin)
router.get("/:employeeId/history", getLeaveBalanceHistory); // Balance history

export default router;