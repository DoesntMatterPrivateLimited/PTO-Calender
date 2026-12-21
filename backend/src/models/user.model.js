import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import autoIncrement from "mongoose-id-auto-increment";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "User name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "User email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*\.\w{2,}$/, "Please fill a valid email address"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false, // Don't return password in queries
    },
    role: {
      type: String,
      enum: ["employee", "manager", "admin"],
      default: "employee",
    },
    profilePicture: {
      type: String,
      default: "",
    },
    phone: {
      type: String,
      trim: true,
    },
    dateOfBirth: {
      type: Date,
    },
    gender: {
      type: String,
      enum: ["male", "female", "other"],
    },
    address: {
      street: String,
      city: String,
      state: String,
      postalCode: String,
      country: String,
    },
    // Employment info
    department: {
      type: String,
      trim: true,
    },
    position: {
      type: String,
      trim: true,
    },
    hireDate: {
      type: Date,
    },
    // Manager relationship
    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    // Status
    isActive: {
      type: Boolean,
      default: true,
    },
    // Password reset
    passwordResetToken: String,
    passwordResetExpires: Date,
    // Last login
    lastLogin: Date,
    // Login attempts for rate limiting
    loginAttempts: {
      type: Number,
      default: 0,
    },
    lockedUntil: Date,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Index for email lookup
userSchema.index({ email: 1 });

// Method to compare password
userSchema.methods.comparePassword = async candidatePassword => {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to create password reset token
userSchema.methods.createPasswordResetToken = function () {
  const resetToken = crypto.randomBytes(32).toString("hex");
  
  this.passwordResetToken = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");
  
  this.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
  
  return resetToken;
};

// Plugin for auto-increment ID
autoIncrement.paginate(userSchema);

export const User = mongoose.model("User", userSchema);