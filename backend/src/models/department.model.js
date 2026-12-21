import mongoose from "mongoose";

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Department name is required"],
      unique: true,
      trim: true,
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
    },
    description: {
      type: String,
      trim: true,
    },
    // Manager of the department
    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    // Active status
    isActive: {
      type: Boolean,
      default: true,
    },
    // Order for display
    order: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Index for active departments
departmentSchema.index({ isActive: 1, name: 1 });

export const Department = mongoose.model("Department", departmentSchema);