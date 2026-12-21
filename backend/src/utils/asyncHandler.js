import asyncHandler from "express-async-handler";

export const asyncHandler = async (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};