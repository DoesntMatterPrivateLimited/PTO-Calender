import mongoose from "mongoose";

const leaveTypeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Leave type name is required"],
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    // Allocation settings
    annualAllocation: {
      type: Number,
      default: 0, // 0 means unlimited or policy-based
    },
    carryForward: {
      type: Boolean,
      default: false,
    },
    expiryPolicy: {
      type: String,
      enum: ["use-it-or-lose", "carry-forward", "expire-at-year-end"],
      default: "use-it-or-lose",
    },
    // Accrual settings
    monthlyAccrual: {
      type: Boolean,
      default: false,
    },
    dailyAccrual: {
      type: Number,
      default: 0,
    },
    // Policy settings
    isPaid: {
      type: Boolean,
      default: true,
    },
    requiresApproval: {
      type: Boolean,
      default: true,
    },
    // Metadata
    isActive: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0, // For ordering in UI
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Index for active leave types
leaveTypeSchema.index({ isActive: 1, name: 1 });

export const LeaveType = mongoose.model("LeaveType", leaveTypeSchema);