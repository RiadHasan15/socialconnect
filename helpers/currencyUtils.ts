// Currency formatting utilities for consistent £ display across the application

/**
 * Format a number as British Pounds currency
 * @param amount - The amount to format
 * @param options - Formatting options
 * @returns Formatted currency string
 */
export const formatCurrency = (
  amount: number | string,
  options: {
    showSymbol?: boolean;
    decimals?: number;
    locale?: string;
  } = {}
): string => {
  const {
    showSymbol = true,
    decimals = 2,
    locale = 'en-GB'
  } = options;

  const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  if (isNaN(numericAmount)) {
    return showSymbol ? '£0.00' : '0.00';
  }

  if (showSymbol) {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'GBP',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(numericAmount);
  } else {
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(numericAmount);
  }
};

/**
 * Format currency for display in tables and cards
 * @param amount - The amount to format
 * @returns Formatted currency string with £ symbol
 */
export const formatDisplayCurrency = (amount: number | string): string => {
  return formatCurrency(amount, { showSymbol: true, decimals: 2 });
};

/**
 * Format currency for input fields (without symbol)
 * @param amount - The amount to format
 * @returns Formatted currency string without symbol
 */
export const formatInputCurrency = (amount: number | string): string => {
  return formatCurrency(amount, { showSymbol: false, decimals: 2 });
};

/**
 * Get the currency symbol
 * @returns The currency symbol (£)
 */
export const getCurrencySymbol = (): string => {
  return '£';
};

/**
 * Parse currency string to number
 * @param currencyString - Currency string to parse
 * @returns Parsed number
 */
export const parseCurrency = (currencyString: string): number => {
  // Remove currency symbols and commas
  const cleaned = currencyString.replace(/[£$,]/g, '');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
};
