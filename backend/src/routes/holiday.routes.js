import express from "express";
import {
  getAllHolidays,
  createHoliday,
  updateHoliday,
  deleteHoliday,
} from "../controllers/holiday.controller.js";

const router = express.Router();

// All routes require authentication
router("/", getAllHolidays);
router("/", createHoliday); // Admin only
router("/:id", updateHoliday); // Admin only
router("/:id", deleteHoliday); // Admin only

export default router;