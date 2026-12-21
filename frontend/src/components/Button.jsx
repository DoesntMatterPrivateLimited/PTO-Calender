import React from "react";
import "./Button.css";

const Button = ({ variant = "primary", children, block = false, ...props }) => {
  const variantClasses = {
    primary: "btn-primary",
    secondary: "btn-secondary",
    danger: "btn-danger",
    success: "btn-success",
  };

  return (
    <button
      className={`btn ${variantClasses[variant]} ${block ? "w-100" : ""}`}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;