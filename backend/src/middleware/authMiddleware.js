import jwt from "jsonwebtoken";
import ErrorResponse from "../utils/errorResponse.js";
import User from "../models/user.model.js";

export const protect = asyncHandler(async (req, res, next) => {
  let token;

  // Check if token exists in headers
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return next(
      new ErrorResponse("Not authorized to access this route", 401)
    );
  }

  // Verify token
  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  // Get user from the token
  const user = await User.findById(decoded.id);

  if (!user) {
    return next(new ErrorResponse("User not found with this token", 401));
  }

  // Check if account is active
  if (!user.isActive) {
    return next(
      new ErrorResponse("Account has been deactivated", 403)
    );
  }

  // Add user to request object
  req.user = user;
  next();
});

// @desc    Authorize specific roles
// @route   Private/Role-based
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(
        new ErrorResponse(
          `User role ${req.user.role} is not authorized to access this route`,
          403
        )
      );
    }
    next();
  };
};

// @desc    Manager checks if assigned to employee
// @route   Private/Manager
export const managerCheck = asyncHandler(async (req, res, next) => {
  const { employeeId } = req.params || req.body;

  let employeeIdToCheck;

  if (req.params.employeeId) {
    employeeIdToCheck = req.params.employeeId;
  } else if (req.body.employeeId) {
    employeeIdToCheck = req.body.employeeId;
  } else if (req.user.managedEmployees) {
    // If manager has managed employees list
    employeeIdToCheck = req.user.managedEmployees[0]?.toString();
  } else {
    // Default: check if the employee being accessed is under this manager
    employeeIdToCheck = req.user._id.toString();
  }

  const employee = await User.findById(employeeIdToCheck).select(
    "+manager"
  );

  if (!employee) {
    return next(new ErrorResponse("Employee not found", 404));
  }

  // If employee has a manager, check if current user is that manager
  if (employee.manager) {
    if (employee.manager.toString() !== req.user._id.toString()) {
      return next(
        new ErrorResponse(
          "You are not assigned as the manager for this employee",
          403
        )
      );
    }
  }

  next();
});

export default { protect, authorize, managerCheck };