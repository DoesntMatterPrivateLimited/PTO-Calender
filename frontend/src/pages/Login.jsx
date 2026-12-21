import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Input, Button } from "../components";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      // This will be handled by the AuthContext
      navigate("/dashboard");
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  return (
    <div className="login-page min-vh-100 d-flex align-items-center justify-content-center">
      <div className="card p-4 shadow" style={{ maxWidth: "400px", width: "100%" }}>
        <h2 className="text-center mb-3">PTO Manager</h2>
        <p className="text-center text-muted mb-4">Sign in to your account</p>

        <form onSubmit={handleLogin} className="mb-0">
          <div className="mb-3">
            <label htmlFor="email" className="form-label">
              Email address
            </label>
            <input
              type="email"
              id="email"
              className="form-control"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label htmlFor="password" className="form-label">
              Password
            </label>
            <input
              type="password"
              id="password"
              className="form-control"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn w-100 mt-3">
            Sign in
          </button>
        </form>

        <p className="text-center mt-3 small">
          Don't have an account?{" "}
          <a href="#" className="underline text-primary">
            Sign up
          </a>
        </p>
      </div>
    </div>
  );
};

export default Login;