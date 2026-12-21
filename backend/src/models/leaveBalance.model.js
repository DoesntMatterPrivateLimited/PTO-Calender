import mongoose from "mongoose";
import autoIncrement from "mongoose-id-auto-increment";

const leaveBalanceSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    leaveType: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LeaveType",
      required: true,
    },
    // Balance tracking
    currentBalance: {
      type: Number,
      required: true,
      default: 0,
    },
    // Allocation tracking
    annualAllocation: {
      type: Number,
      default: 0,
    },
    usedThisYear: {
      type: Number,
      default: 0,
    },
    carriedForwardFromPrevious: {
      type: Number,
      default: 0,
    },
    // Balance limits
    minimumBalance: {
      type: Number,
      default: 0,
    },
    // History is tracked via leaveTransactions
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound index to ensure one balance record per employee + leave type
leaveBalanceSchema.index({ employee: 1, leaveType: 1 }, { unique: true });

export const LeaveBalance = mongoose.model("LeaveBalance", leaveBalanceSchema);