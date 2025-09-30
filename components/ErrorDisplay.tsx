import React from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import { Button } from "./Button";
import styles from "./ErrorDisplay.module.css";

interface ErrorDisplayProps {
  error?: Error | null;
  title?: string;
  message?: string;
  variant?: "inline" | "page" | "card";
  showRefresh?: boolean;
  showHome?: boolean;
  onRefresh?: () => void;
  onGoHome?: () => void;
  className?: string;
}

export const ErrorDisplay: React.FC<ErrorDisplayProps> = ({
  error,
  title = "Something went wrong",
  message,
  variant = "inline",
  showRefresh = true,
  showHome = false,
  onRefresh,
  onGoHome,
  className = ""
}) => {
  const errorMessage = message || error?.message || "An unexpected error occurred. Please try again.";
  
  const handleRefresh = () => {
    if (onRefresh) {
      onRefresh();
    } else {
      window.location.reload();
    }
  };

  const handleGoHome = () => {
    if (onGoHome) {
      onGoHome();
    } else {
      window.location.href = "/";
    }
  };

  const baseClasses = `${styles.errorDisplay} ${styles[variant]} ${className}`;

  return (
    <div className={baseClasses} role="alert">
      <div className={styles.icon}>
        <AlertTriangle size={variant === "page" ? 48 : 24} />
      </div>
      
      <div className={styles.content}>
        <h3 className={styles.title}>{title}</h3>
        <p className={styles.message}>{errorMessage}</p>
        
        {(showRefresh || showHome) && (
          <div className={styles.actions}>
            {showRefresh && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                className={styles.actionButton}
              >
                <RefreshCw size={16} />
                Try Again
              </Button>
            )}
            {showHome && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleGoHome}
                className={styles.actionButton}
              >
                <Home size={16} />
                Go Home
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Form-specific error display
interface FormErrorProps {
  error?: string;
  className?: string;
}

export const FormError: React.FC<FormErrorProps> = ({ error, className = "" }) => {
  if (!error) return null;

  return (
    <div className={`${styles.formError} ${className}`} role="alert">
      <AlertTriangle size={16} />
      <span>{error}</span>
    </div>
  );
};

// Success message component
interface SuccessDisplayProps {
  message: string;
  variant?: "inline" | "card";
  className?: string;
  onDismiss?: () => void;
}

export const SuccessDisplay: React.FC<SuccessDisplayProps> = ({
  message,
  variant = "inline",
  className = "",
  onDismiss
}) => {
  return (
    <div className={`${styles.successDisplay} ${styles[variant]} ${className}`} role="status">
      <div className={styles.successIcon}>
        ✓
      </div>
      <span className={styles.successMessage}>{message}</span>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className={styles.dismissButton}
          aria-label="Dismiss message"
        >
          ×
        </button>
      )}
    </div>
  );
};