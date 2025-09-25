import { supabaseServer } from './supabaseServer';

// Supported currencies
export const SUPPORTED_CURRENCIES = ['GBP', 'USD', 'EUR'] as const;
export type Currency = typeof SUPPORTED_CURRENCIES[number];

// Base reporting currency
export const REPORTING_CURRENCY: Currency = 'GBP';

export interface ExchangeRate {
  from_currency: Currency;
  to_currency: Currency;
  rate: number;
  created_at: string;
}

export interface CurrencyAmount {
  amount_minor: number;
  currency: Currency;
  reporting_amount_minor?: number; // Converted to reporting currency
  fx_rate?: number;
}

/**
 * Fetch latest exchange rates from external API (mock implementation)
 * In production, this would call a real FX API like Fixer.io, CurrencyAPI, etc.
 */
export async function fetchLatestExchangeRates(): Promise<ExchangeRate[]> {
  // Mock exchange rates - in production, fetch from external API
  const mockRates = [
    { from_currency: 'USD' as Currency, to_currency: 'GBP' as Currency, rate: 0.79 },
    { from_currency: 'EUR' as Currency, to_currency: 'GBP' as Currency, rate: 0.86 },
    { from_currency: 'GBP' as Currency, to_currency: 'USD' as Currency, rate: 1.27 },
    { from_currency: 'GBP' as Currency, to_currency: 'EUR' as Currency, rate: 1.16 },
    { from_currency: 'USD' as Currency, to_currency: 'EUR' as Currency, rate: 0.91 },
    { from_currency: 'EUR' as Currency, to_currency: 'USD' as Currency, rate: 1.10 },
  ];
  
  return mockRates.map(rate => ({
    ...rate,
    created_at: new Date().toISOString(),
  }));
}

/**
 * Store exchange rates in database
 */
export async function storeExchangeRates(rates: ExchangeRate[]): Promise<void> {
  if (!supabaseServer) throw new Error('Supabase server not configured');
  
  // Create exchange_rates table if needed and insert rates
  const { error } = await supabaseServer
    .from('exchange_rates')
    .upsert(rates, { 
      onConflict: 'from_currency,to_currency',
      ignoreDuplicates: false 
    });
  
  if (error) throw error;
}

/**
 * Get latest exchange rate between two currencies
 */
export async function getExchangeRate(fromCurrency: Currency, toCurrency: Currency): Promise<number> {
  if (fromCurrency === toCurrency) return 1.0;
  if (!supabaseServer) throw new Error('Supabase server not configured');
  
  const { data, error } = await supabaseServer
    .from('exchange_rates')
    .select('rate')
    .eq('from_currency', fromCurrency)
    .eq('to_currency', toCurrency)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();
  
  if (error || !data) {
    // Fallback to mock rates if DB lookup fails
    const mockRates = await fetchLatestExchangeRates();
    const rate = mockRates.find(r => r.from_currency === fromCurrency && r.to_currency === toCurrency);
    return rate?.rate || 1.0;
  }
  
  return data.rate;
}

/**
 * Convert amount to reporting currency
 */
export async function convertToReportingCurrency(amount: CurrencyAmount): Promise<CurrencyAmount> {
  if (amount.currency === REPORTING_CURRENCY) {
    return {
      ...amount,
      reporting_amount_minor: amount.amount_minor,
      fx_rate: 1.0,
    };
  }
  
  const fxRate = await getExchangeRate(amount.currency, REPORTING_CURRENCY);
  const reportingAmount = Math.round(amount.amount_minor * fxRate);
  
  return {
    ...amount,
    reporting_amount_minor: reportingAmount,
    fx_rate: fxRate,
  };
}

/**
 * Format amount for display
 */
export function formatCurrency(amountMinor: number, currency: Currency): string {
  const symbols: Record<Currency, string> = {
    GBP: '£',
    USD: '$',
    EUR: '€',
  };
  
  const amount = amountMinor / 100;
  return `${symbols[currency]}${amount.toFixed(2)}`;
}

/**
 * Get coin pack for specific currency
 */
export function getCoinPackByCurrency(packType: 'small' | 'medium' | 'large', currency: Currency) {
  const packs = {
    small: { coins: 500, amount_gbp: 499, amount_usd: 629, amount_eur: 579 },
    medium: { coins: 1200, amount_gbp: 999, amount_usd: 1259, amount_eur: 1159 },
    large: { coins: 2500, amount_gbp: 1999, amount_usd: 2519, amount_eur: 2319 },
  };
  
  const pack = packs[packType];
  const amounts: Record<Currency, number> = {
    GBP: pack.amount_gbp,
    USD: pack.amount_usd,
    EUR: pack.amount_eur,
  };
  
  return {
    pack_id: `${packType}_${currency.toLowerCase()}`,
    label: `${pack.coins} Coins`,
    coins: pack.coins,
    amount_minor: amounts[currency],
    currency,
    is_active: true,
  };
}

/**
 * Daily job to update exchange rates
 */
export async function updateDailyExchangeRates(): Promise<void> {
  try {
    const rates = await fetchLatestExchangeRates();
    await storeExchangeRates(rates);
    console.log(`Updated ${rates.length} exchange rates`);
  } catch (error) {
    console.error('Failed to update exchange rates:', error);
    throw error;
  }
}
