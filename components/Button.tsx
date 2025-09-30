import React from "react";
import { Slot } from "@radix-ui/react-slot";
import { Spinner } from "./Spinner";
import styles from "./Button.module.css";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | "primary"
    | "outline"
    | "ghost"
    | "link"
    | "secondary"
    | "destructive";
  size?: "sm" | "md" | "lg" | "icon" | "icon-sm" | "icon-md" | "icon-lg";
  asChild?: boolean;
  loading?: boolean;
  loadingText?: string;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = "primary",
      size = "md",
      asChild = false,
      className,
      disabled,
      type = "button",
      loading = false,
      loadingText,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";
    const isDisabled = disabled || loading;
    
    const spinnerSize = size === "sm" || size?.includes("icon") ? "sm" : 
                       size === "lg" ? "md" : "sm";

    return (
      <Comp
        ref={ref}
        type={type}
        className={`
        ${styles.button} 
        ${styles[variant]} 
        ${styles[size]} 
        ${isDisabled ? styles.disabled : ""} 
        ${loading ? styles.loading : ""} 
        ${className || ""}
      `}
        disabled={isDisabled}
        {...props}
      >
        {loading && (
          <span className={styles.loadingSpinner}>
            <Spinner size={spinnerSize} />
          </span>
        )}
        <span className={loading ? styles.loadingText : ""}>
          {loading && loadingText ? loadingText : children}
        </span>
      </Comp>
    );
  },
);

Button.displayName = "Button";
