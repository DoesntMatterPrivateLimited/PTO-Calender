import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import "./App.css";

// Login page
import Login from "./pages/Login";

// Dashboard pages
import Dashboard from "./pages/Dashboard";
import Leave from "./pages/Leave";
import Calendar from "./pages/Calendar";
import Admin from "./pages/Admin";

// Layouts
import { AuthLayout, MainLayout } from "./layouts";

// Context
import { AuthContext } from "./context";

function App() {
  return (
    <AuthLayout>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<MainLayout>...</MainLayout>} />
        </Routes>
      </Router>
    </AuthLayout>
  );
}

export default App;