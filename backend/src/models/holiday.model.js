import mongoose from "mongoose";

const holidaySchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: true,
    },
    name: {
      type: String,
      required: [true, "Holiday name is required"],
      trim: true,
    },
    // Optional: specific year/range
    year: {
      type: Number,
    },
    // Optional: country/region specific
    country: {
      type: String,
      default: "India",
    },
    // Optional: state-specific (e.g., Maharashtra)
    state: {
      type: String,
      default: "Maharashtra",
    },
    // Description
    description: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Ensure unique dates (no duplicate holidays on same date)
holidaySchema.index({ date: 1, name: 1 }, { unique: true });

export const Holiday = mongoose.model("Holiday", holidaySchema);