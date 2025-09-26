import React, { forwardRef, LabelHTMLAttributes } from "react";
import styles from "./Label.module.css";

interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
}

export const Label = forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, children, required, ...props }, ref) => {
    return (
      <label
        ref={ref}
        className={`${styles.label} ${className || ""}`}
        {...props}
      >
        {children}
        {required && <span className={styles.required} aria-label="required">*</span>}
      </label>
    );
  }
);

Label.displayName = "Label";
