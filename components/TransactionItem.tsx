import React from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { CoinTransaction } from "../helpers/useAuth";
import styles from "./TransactionItem.module.css";

interface TransactionItemProps {
  transaction: CoinTransaction;
  className?: string;
}

const formatRelativeTime = (date: Date): string => {
  const now = new Date();
  const seconds = Math.round((now.getTime() - date.getTime()) / 1000);
  const minutes = Math.round(seconds / 60);
  const hours = Math.round(minutes / 60);
  const days = Math.round(hours / 24);

  if (seconds < 60) return `${seconds}s ago`;
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const TransactionItem = ({ transaction, className }: TransactionItemProps) => {
  const { type, amount, description, timestamp } = transaction;
  const isSpend = type === "spend";

  const Icon = isSpend ? ArrowUpRight : ArrowDownLeft;
  const amountSign = isSpend ? "-" : "+";
  const amountClass = isSpend ? styles.spend : styles.add;

  return (
    <div className={`${styles.item} ${className || ''}`}>
      <div className={`${styles.iconContainer} ${amountClass}`}>
        <Icon size={20} />
      </div>
      <div className={styles.details}>
        <p className={styles.description}>{description}</p>
        <p className={styles.timestamp}>{formatRelativeTime(timestamp)}</p>
      </div>
      <div className={`${styles.amount} ${amountClass}`}>
        {amountSign}
        {amount.toLocaleString()}
      </div>
    </div>
  );
};
