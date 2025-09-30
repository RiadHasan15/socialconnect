import React from "react";
import { AlertTriangle } from "lucide-react";
import styles from "./FormField.module.css";

interface FormFieldProps {
  label?: string;
  error?: string;
  required?: boolean;
  loading?: boolean;
  description?: string;
  className?: string;
  children: React.ReactNode;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  error,
  required,
  loading,
  description,
  className,
  children,
}) => {
  return (
    <div className={`${styles.formField} ${className || ""}`}>
      {label && (
        <label className={styles.label}>
          {label}
          {required && <span className={styles.required}>*</span>}
          {loading && <span className={styles.loadingIndicator}></span>}
        </label>
      )}
      
      {description && (
        <p className={styles.description}>{description}</p>
      )}
      
      <div className={styles.inputWrapper}>
        {children}
      </div>
      
      {error && (
        <div className={styles.error}>
          <AlertTriangle className={styles.errorIcon} />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
  loading?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, loading, disabled, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={`
          ${styles.input}
          ${error ? styles.inputError : ""}
          ${loading ? styles.inputLoading : ""}
          ${className || ""}
        `}
        disabled={disabled || loading}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
  loading?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, loading, disabled, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={`
          ${styles.textarea}
          ${error ? styles.inputError : ""}
          ${loading ? styles.inputLoading : ""}
          ${className || ""}
        `}
        disabled={disabled || loading}
        {...props}
      />
    );
  }
);

Textarea.displayName = "Textarea";

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
  loading?: boolean;
  placeholder?: string;
  options: Array<{ value: string; label: string; disabled?: boolean }>;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, error, loading, disabled, placeholder, options, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={`
          ${styles.select}
          ${error ? styles.inputError : ""}
          ${loading ? styles.inputLoading : ""}
          ${className || ""}
        `}
        disabled={disabled || loading}
        {...props}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((option) => (
          <option 
            key={option.value} 
            value={option.value}
            disabled={option.disabled}
          >
            {option.label}
          </option>
        ))}
      </select>
    );
  }
);

Select.displayName = "Select";