import asyncHandler from "../utils/asyncHandler.js";
import ErrorResponse from "../utils/errorResponse.js";
import Holiday from "../models/holiday.model.js";

export const getAllHolidays = asyncHandler(async (req, res, next) => {
  const holidays = await Holiday.find()
    .sort({ date: 1 });

  res.status(200).json({
    success: true,
    count: holidays.length,
    data: holidays,
  });
});

export const createHoliday = asyncHandler(async (req, res, next) => {
  const { date, name, description, country, state } = req.body;

  const holiday = await Holiday.create({
    date,
    name,
    description,
    country: country || "India",
    state: state || "Maharashtra",
  });

  res.status(201).json({
    success: true,
    data: holiday,
  });
});

export const updateHoliday = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const holiday = await Holiday.findByIdAndUpdate(id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!holiday) {
    return next(new ErrorResponse("Holiday not found", 404));
  }

  res.status(200).json({
    success: true,
    data: holiday,
  });
});

export const deleteHoliday = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const holiday = await Holiday.findByIdAndDelete(id);

  if (!holiday) {
    return next(new ErrorResponse("Holiday not found", 404));
  }

  res.status(200).json({
    success: true,
    data: {},
  });
});