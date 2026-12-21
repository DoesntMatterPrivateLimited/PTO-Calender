import express from "express";
import {
  createLeaveRequest,
  getEmployeeLeaveRequests,
  getLeaveRequest,
  updateLeaveRequestStatus,
} from "../controllers/leaveRequest.controller.js";

const router = express.Router();

// Employee routes
router.post("/", createLeaveRequest); // Employee creates request
router.get("/my-requests", getEmployeeLeaveRequests); // Employee's requests

// Manager/Admin routes
router.get("/pending", getEmployeeLeaveRequests); // Pending requests for manager
router.get("/:id", getLeaveRequest);
router.patch("/:id", updateLeaveRequestStatus); // Approve/reject

export default router;