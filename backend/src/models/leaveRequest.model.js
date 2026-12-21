import mongoose from "mongoose";
import autoIncrement from "mongoose-id-auto-increment";

const leaveRequestSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Leave details
    leaveType: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LeaveType",
      required: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    // Type of leave (full-day or half-day)
    type: {
      type: String,
      enum: ["full-day", "half-day"],
      default: "full-day",
    },
    // Half-day specification (morning or afternoon)
    halfDayType: {
      type: String,
      enum: ["morning", "afternoon"],
    },
    reason: {
      type: String,
      trim: true,
    },
    // Status
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    // Approval
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    approvedAt: Date,
    rejectionReason: {
      type: String,
      trim: true,
    },
    // Balance impact
    daysRequested: {
      type: Number,
      required: true,
    },
    // Handover notes
    handoverNotes: {
      type: String,
      trim: true,
    },
    // Attachment (if enabled)
    attachment: {
      type: String, // URL to attachment
    },
    // Audit
    cancellationReason: {
      type: String,
      trim: true,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    cancelledAt: Date,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Index for querying requests by employee and status
leaveRequestSchema.index({ employee: 1, status: 1 });
leaveRequestSchema.index({ approvedBy: 1, status: 1 });

// Method to calculate days (excluding weekends and holidays)
leaveRequestSchema.methods.calculateDays = function () {
  // This will be calculated server-side considering company holidays
  // For now, basic calculation excluding weekends
  const start = new Date(this.startDate);
  const end = new Date(this.endDate);
  
  let days = 0;
  const current = new Date(start);
  
  while (current <= end) {
    const day = current.getDay();
    // 0 = Sunday, 6 = Saturday - skip weekends
    if (day !== 0 && day !== 6) {
      days++;
    }
    current.setDate(current.getDate() + 1);
  }
  
  return days;
};

export const LeaveRequest = mongoose.model("LeaveRequest", leaveRequestSchema);