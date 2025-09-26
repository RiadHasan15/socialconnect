import React from 'react';
import { ArrowUp, ArrowDown } from 'lucide-react';
import styles from './AdminStatsCard.module.css';

interface AdminStatsCardProps {
  title: string;
  value: string;
  change: string;
  icon: React.ReactNode;
  changeType?: 'default' | 'destructive';
  className?: string;
}

export const AdminStatsCard = ({
  title,
  value,
  change,
  icon,
  changeType = 'default',
  className,
}: AdminStatsCardProps) => {
  const isPositive = change.startsWith('+');
  const isNegative = change.startsWith('-');

  return (
    <div className={`${styles.card} ${className || ''}`}>
      <div className={styles.header}>
        <h3 className={styles.title}>{title}</h3>
        <div className={styles.iconWrapper}>{icon}</div>
      </div>
      <p className={styles.value}>{value}</p>
      <div className={styles.footer}>
        <span className={`${styles.change} ${isPositive ? styles.positive : ''} ${isNegative ? styles.negative : ''} ${changeType === 'destructive' ? styles.destructive : ''}`}>
          {isPositive && <ArrowUp size={14} />}
          {isNegative && <ArrowDown size={14} />}
          {change}
        </span>
      </div>
    </div>
  );
};
