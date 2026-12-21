import asyncHandler from "../utils/asyncHandler.js";
import ErrorResponse from "../utils/errorResponse.js";
import Department from "../models/department.model.js";

export const getAllDepartments = asyncHandler(async (req, res, next) => {
  const departments = await Department.find().sort({ name: 1 });

  res.status(200).json({
    success: true,
    count: departments.length,
    data: departments,
  });
});

export const getDepartmentById = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const department = await Department.findById(id);

  if (!department) {
    return next(new ErrorResponse("Department not found", 404));
  }

  res.status(200).json({
    success: true,
    data: department,
  });
});

export const createDepartment = asyncHandler(async (req, res, next) => {
  const { name, code, description } = req.body;

  const department = await Department.create({
    name,
    code,
    description,
  });

  res.status(201).json({
    success: true,
    data: department,
  });
});

export const updateDepartment = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const department = await Department.findByIdAndUpdate(id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!department) {
    return next(new ErrorResponse("Department not found", 404));
  }

  res.status(200).json({
    success: true,
    data: department,
  });
});

export const deleteDepartment = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const department = await Department.findByIdAndDelete(id);

  if (!department) {
    return next(new ErrorResponse("Department not found", 404));
  }

  res.status(200).json({
    success: true,
    data: {},
  });
});