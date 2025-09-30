import React from "react";
import { Button } from "./Button";
import styles from "./FormSubmit.module.css";

interface FormSubmitProps {
  loading?: boolean;
  disabled?: boolean;
  loadingText?: string;
  children?: React.ReactNode;
  variant?: "primary" | "outline" | "ghost" | "link" | "secondary" | "destructive";
  size?: "sm" | "md" | "lg";
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

export const FormSubmit: React.FC<FormSubmitProps> = ({
  loading = false,
  disabled = false,
  loadingText = "Submitting...",
  children = "Submit",
  variant = "primary",
  size = "lg",
  className,
  onClick,
}) => {
  return (
    <div className={`${styles.formSubmit} ${className || ""}`}>
      <Button
        type="submit"
        variant={variant}
        size={size}
        loading={loading}
        loadingText={loadingText}
        disabled={disabled || loading}
        onClick={onClick}
        className={styles.submitButton}
      >
        {children}
      </Button>
    </div>
  );
};

interface FormActionsProps {
  children: React.ReactNode;
  className?: string;
  align?: "left" | "center" | "right" | "space-between";
  gap?: "sm" | "md" | "lg";
}

export const FormActions: React.FC<FormActionsProps> = ({
  children,
  className,
  align = "right",
  gap = "md",
}) => {
  return (
    <div 
      className={`
        ${styles.formActions} 
        ${styles[`align-${align}`]} 
        ${styles[`gap-${gap}`]} 
        ${className || ""}
      `}
    >
      {children}
    </div>
  );
};

interface AsyncFormWrapperProps {
  onSubmit: (formData: FormData) => Promise<void>;
  loading?: boolean;
  onLoadingChange?: (loading: boolean) => void;
  onError?: (error: Error) => void;
  onSuccess?: () => void;
  resetOnSuccess?: boolean;
  children: React.ReactNode;
  className?: string;
}

export const AsyncFormWrapper: React.FC<AsyncFormWrapperProps> = ({
  onSubmit,
  loading: externalLoading = false,
  onLoadingChange,
  onError,
  onSuccess,
  resetOnSuccess = false,
  children,
  className,
}) => {
  const [internalLoading, setInternalLoading] = React.useState(false);
  const formRef = React.useRef<HTMLFormElement>(null);

  const isLoading = externalLoading || internalLoading;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (isLoading) return;

    const form = e.currentTarget;
    const formData = new FormData(form);

    try {
      setInternalLoading(true);
      onLoadingChange?.(true);

      await onSubmit(formData);
      
      onSuccess?.();
      
      if (resetOnSuccess) {
        form.reset();
      }
    } catch (error) {
      const err = error instanceof Error ? error : new Error('An error occurred');
      onError?.(err);
    } finally {
      setInternalLoading(false);
      onLoadingChange?.(false);
    }
  };

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className={`${styles.asyncForm} ${className || ""}`}
    >
      {children}
    </form>
  );
};