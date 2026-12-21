import express from "express";
import {
  getAllEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deactivateEmployee,
  assignManager,
} from "../controllers/employee.controller.js";

const router = express.Router();

// All routes require authentication
router("/", getAllEmployees);
router("/:id", getEmployeeById);
router("/", createEmployee); // Admin only
router("/:id", updateEmployee); // Admin/Manager
router("/:id/deactivate", deactivateEmployee); // Admin only
router("/:id/assign-manager", assignManager); // Admin only

export default router;