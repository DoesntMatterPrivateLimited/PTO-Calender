import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import errorMiddleware from "./middleware/errorMiddleware.js";
import authRouter from "./routes/auth.routes.js";
import leaveRequestRouter from "./routes/leaveRequest.routes.js";
import leaveBalanceRouter from "./routes/leaveBalance.routes.js";
import employeeRouter from "./routes/employee.routes.js";
import holidayRouter from "./routes/holiday.routes.js";

const app = express();

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || "http://localhost:3000",
  credentials: true,
}));
app.use(express.json({ limit: "10mb" }));

// Routes
app.use("/api/auth", authRouter);
app.use("/api/leave-requests", leaveRequestRouter);
app.use("/api/leave-balances", leaveBalanceRouter);
app.use("/api/employees", employeeRouter);
app.use("/api/holidays", holidayRouter);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "PTO Manager API is running" });
});

// Error handling middleware
app.use(errorMiddleware);

const PORT = process.env.PORT || 4000;

const startServer = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("Connected to MongoDB");

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

startServer();