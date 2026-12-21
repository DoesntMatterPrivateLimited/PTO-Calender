export class ErrorResponse extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode || 500;
    this.status = `${statusCode}`.startsWith("4") || `${statusCode}`.startsWith("5") ? "fail" : "error";
    Error.captureStackTrace(this, this.constructor);
  }
}

export const sendErrorDev = (err, res) => {
  res.status(err.statusCode || 500).json({
    success: err.status === "fail",
    error: err,
    message: err.message,
    stack: err.stack,
  });
};

export const sendErrorProd = (err, res) => {
  // Operational, trusted error: send message
  if (err.isOperational) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  } // Programming or other unknown error: don't leak error details
  else {
    // 1) Log error
    console.error("ERROR 🔥", err);
    // 2) Send generic message
    res.status(500).json({
      success: false,
      message: "Something went wrong!",
    });
  }
};