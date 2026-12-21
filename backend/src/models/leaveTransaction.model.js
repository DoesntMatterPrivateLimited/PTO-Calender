import mongoose from "mongoose";
import autoIncrement from "mongoose-id-auto-increment";

const leaveTransactionSchema = new mongoose.Schema(
  {
    leaveBalance: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LeaveBalance",
      required: true,
    },
    type: {
      type: String,
      enum: ["credit", "debit", "adjustment"],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    description: {
      type: String,
      trim: true,
    },
    // Reference to related request
    relatedRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LeaveRequest",
    },
    // Reference to who made the adjustment
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Index for querying transactions by leave balance
leaveTransactionSchema.index({ leaveBalance: 1, createdAt: -1 });

export const LeaveTransaction = mongoose.model(
  "LeaveTransaction",
  leaveTransactionSchema
);