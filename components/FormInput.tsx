import React from "react";
import { FormItem, FormLabel, FormControl, FormDescription, FormMessage, useFormContext } from "./Form";
import { Input, Textarea, Select } from "./FormField";
import styles from "./FormInput.module.css";

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  name: string;
  label?: string;
  description?: string;
  loading?: boolean;
  showError?: boolean;
}

export const FormInput: React.FC<FormInputProps> = ({
  name,
  label,
  description,
  loading = false,
  showError = true,
  ...props
}) => {
  const formContext = useFormContext();
  
  if (!formContext) {
    throw new Error("FormInput must be used within a Form");
  }

  const { values, setValues, errors, validateField } = formContext;
  const fieldError = getNestedValue(errors, name);
  const fieldValue = getNestedValue(values, name) || "";

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setValues((prev: any) => setNestedValue(prev, name, newValue));
    
    // Validate on change if there's an existing error
    if (fieldError) {
      validateField(name);
    }
  };

  const handleBlur = () => {
    validateField(name);
  };

  return (
    <FormItem name={name}>
      {label && <FormLabel>{label}</FormLabel>}
      <FormControl>
        <Input
          {...props}
          value={fieldValue}
          onChange={handleChange}
          onBlur={handleBlur}
          error={!!fieldError}
          loading={loading}
          className={`${props.className || ""} ${loading ? styles.loadingInput : ""}`}
        />
      </FormControl>
      {description && <FormDescription>{description}</FormDescription>}
      {showError && <FormMessage />}
    </FormItem>
  );
};

interface FormTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  name: string;
  label?: string;
  description?: string;
  loading?: boolean;
  showError?: boolean;
}

export const FormTextarea: React.FC<FormTextareaProps> = ({
  name,
  label,
  description,
  loading = false,
  showError = true,
  ...props
}) => {
  const formContext = useFormContext();
  
  if (!formContext) {
    throw new Error("FormTextarea must be used within a Form");
  }

  const { values, setValues, errors, validateField } = formContext;
  const fieldError = getNestedValue(errors, name);
  const fieldValue = getNestedValue(values, name) || "";

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    setValues((prev: any) => setNestedValue(prev, name, newValue));
    
    if (fieldError) {
      validateField(name);
    }
  };

  const handleBlur = () => {
    validateField(name);
  };

  return (
    <FormItem name={name}>
      {label && <FormLabel>{label}</FormLabel>}
      <FormControl>
        <Textarea
          {...props}
          value={fieldValue}
          onChange={handleChange}
          onBlur={handleBlur}
          error={!!fieldError}
          loading={loading}
          className={`${props.className || ""} ${loading ? styles.loadingInput : ""}`}
        />
      </FormControl>
      {description && <FormDescription>{description}</FormDescription>}
      {showError && <FormMessage />}
    </FormItem>
  );
};

interface FormSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  name: string;
  label?: string;
  description?: string;
  loading?: boolean;
  showError?: boolean;
  options: Array<{ value: string; label: string; disabled?: boolean }>;
  placeholder?: string;
}

export const FormSelect: React.FC<FormSelectProps> = ({
  name,
  label,
  description,
  loading = false,
  showError = true,
  options,
  placeholder,
  ...props
}) => {
  const formContext = useFormContext();
  
  if (!formContext) {
    throw new Error("FormSelect must be used within a Form");
  }

  const { values, setValues, errors, validateField } = formContext;
  const fieldError = getNestedValue(errors, name);
  const fieldValue = getNestedValue(values, name) || "";

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newValue = e.target.value;
    setValues((prev: any) => setNestedValue(prev, name, newValue));
    
    if (fieldError) {
      validateField(name);
    }
  };

  const handleBlur = () => {
    validateField(name);
  };

  return (
    <FormItem name={name}>
      {label && <FormLabel>{label}</FormLabel>}
      <FormControl>
        <Select
          {...props}
          value={fieldValue}
          onChange={handleChange}
          onBlur={handleBlur}
          error={!!fieldError}
          loading={loading}
          options={options}
          placeholder={placeholder}
          className={`${props.className || ""} ${loading ? styles.loadingInput : ""}`}
        />
      </FormControl>
      {description && <FormDescription>{description}</FormDescription>}
      {showError && <FormMessage />}
    </FormItem>
  );
};

// Helper functions for nested object manipulation
function getNestedValue(obj: any, path: string): any {
  return path.split('.').reduce((current, key) => current?.[key], obj);
}

function setNestedValue(obj: any, path: string, value: any): any {
  const keys = path.split('.');
  const result = { ...obj };
  let current = result;

  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (!(key in current) || typeof current[key] !== 'object') {
      current[key] = {};
    } else {
      current[key] = { ...current[key] };
    }
    current = current[key];
  }

  current[keys[keys.length - 1]] = value;
  return result;
}