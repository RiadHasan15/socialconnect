/**
 * Alert Component
 * Reusable alert component for notifications and messages
 */

import React from 'react';
import { AlertCircle, CheckCircle, Info, XCircle, AlertTriangle } from 'lucide-react';
import styles from './Alert.module.css';

export type AlertVariant = 'default' | 'destructive' | 'success' | 'warning' | 'info';

interface AlertProps {
  children: React.ReactNode;
  variant?: AlertVariant;
  className?: string;
}

export const Alert: React.FC<AlertProps> = ({ 
  children, 
  variant = 'default',
  className = '' 
}) => {
  const getIcon = () => {
    switch (variant) {
      case 'destructive':
        return <XCircle size={16} />;
      case 'success':
        return <CheckCircle size={16} />;
      case 'warning':
        return <AlertTriangle size={16} />;
      case 'info':
        return <Info size={16} />;
      default:
        return <AlertCircle size={16} />;
    }
  };

  return (
    <div className={`${styles.alert} ${styles[variant]} ${className}`}>
      <div className={styles.alertIcon}>
        {getIcon()}
      </div>
      <div className={styles.alertContent}>
        {children}
      </div>
    </div>
  );
};

interface AlertDescriptionProps {
  children: React.ReactNode;
  className?: string;
}

export const AlertDescription: React.FC<AlertDescriptionProps> = ({ 
  children, 
  className = '' 
}) => {
  return (
    <div className={`${styles.alertDescription} ${className}`}>
      {children}
    </div>
  );
};

interface AlertTitleProps {
  children: React.ReactNode;
  className?: string;
}

export const AlertTitle: React.FC<AlertTitleProps> = ({ 
  children, 
  className = '' 
}) => {
  return (
    <h4 className={`${styles.alertTitle} ${className}`}>
      {children}
    </h4>
  );
};
