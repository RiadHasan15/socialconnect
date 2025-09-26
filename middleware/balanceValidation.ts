/**
 * Balance Validation Middleware
 * Critical security middleware that validates user balance before any coin spending operation
 * Must be used on all financial endpoints to prevent overdrafts and fraud
 */

import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { FinancialSecurityService } from '../helpers/financialSecurity';

export interface BalanceValidationOptions {
  amountField?: string; // Field name containing the amount (default: 'amount')
  requiresAuth?: boolean; // Whether authentication is required (default: true)
  transactionType?: string; // Type of transaction for logging
  skipValidation?: boolean; // Skip validation for system operations
}

/**
 * Middleware to validate user balance before processing financial operations
 */
export function withBalanceValidation(
  handler: (req: NextRequest) => Promise<NextResponse>,
  options: BalanceValidationOptions = {}
) {
  return async (req: NextRequest): Promise<NextResponse> => {
    const {
      amountField = 'amount',
      requiresAuth = true,
      transactionType = 'general',
      skipValidation = false
    } = options;

    try {
      // Skip validation if explicitly disabled (for admin operations)
      if (skipValidation) {
        return await handler(req);
      }

      const supabase = createRouteHandlerClient({ cookies });

      // Authenticate user if required
      let userId: string | null = null;
      if (requiresAuth) {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        
        if (authError || !user) {
          return NextResponse.json(
            { error: 'Authentication required for financial operations' },
            { status: 401 }
          );
        }
        
        userId = user.id;
      }

      // Extract amount from request body
      let requestBody: any;
      try {
        const body = await req.text();
        requestBody = body ? JSON.parse(body) : {};
      } catch (error) {
        return NextResponse.json(
          { error: 'Invalid request body format' },
          { status: 400 }
        );
      }

      const amount = requestBody[amountField];

      // Validate amount format
      if (amount === undefined || amount === null) {
        return NextResponse.json(
          { error: `Missing required field: ${amountField}` },
          { status: 400 }
        );
      }

      const numericAmount = parseFloat(amount);
      if (isNaN(numericAmount) || numericAmount <= 0) {
        return NextResponse.json(
          { error: 'Invalid amount: must be a positive number' },
          { status: 400 }
        );
      }

      // Perform balance validation if user is authenticated
      if (userId) {
        console.log(`[BalanceMiddleware] Validating balance for user ${userId}, amount: ${numericAmount}, type: ${transactionType}`);

        const balanceResult = await FinancialSecurityService.validateBalance(
          userId,
          numericAmount,
          transactionType
        );

        if (!balanceResult.isValid) {
          console.warn(`[BalanceMiddleware] Balance validation failed:`, balanceResult.error);
          
          return NextResponse.json(
            {
              error: 'Insufficient balance',
              details: {
                available: balanceResult.availableBalance,
                required: numericAmount,
                held: balanceResult.heldBalance,
                message: balanceResult.error
              }
            },
            { status: 400 }
          );
        }

        // Check transaction limits based on user tier
        const { data: userProfile } = await supabase
          .from('profiles')
          .select('plan')
          .eq('id', userId)
          .single();

        const userTier = userProfile?.plan || 'free';
        const limits = FinancialSecurityService.getTransactionLimits(userTier);

        if (numericAmount > limits.perTransactionLimit) {
          return NextResponse.json(
            {
              error: 'Transaction amount exceeds limit',
              details: {
                amount: numericAmount,
                limit: limits.perTransactionLimit,
                userTier: userTier
              }
            },
            { status: 400 }
          );
        }

        // Check daily/monthly limits by calling database function
        const { data: userLimits } = await supabase.rpc('get_user_transaction_limits', {
          p_user_id: userId
        });

        if (userLimits) {
          const dailyRemaining = userLimits.daily_limit - userLimits.daily_spent;
          const monthlyRemaining = userLimits.monthly_limit - userLimits.monthly_spent;

          if (numericAmount > dailyRemaining) {
            return NextResponse.json(
              {
                error: 'Daily spending limit exceeded',
                details: {
                  dailyLimit: userLimits.daily_limit,
                  dailySpent: userLimits.daily_spent,
                  dailyRemaining: dailyRemaining,
                  requestedAmount: numericAmount
                }
              },
              { status: 400 }
            );
          }

          if (numericAmount > monthlyRemaining) {
            return NextResponse.json(
              {
                error: 'Monthly spending limit exceeded',
                details: {
                  monthlyLimit: userLimits.monthly_limit,
                  monthlySpent: userLimits.monthly_spent,
                  monthlyRemaining: monthlyRemaining,
                  requestedAmount: numericAmount
                }
              },
              { status: 400 }
            );
          }
        }

        console.log(`[BalanceMiddleware] Balance validation passed for user ${userId}`);
      }

      // Add validated data to request context
      const newRequest = new NextRequest(req.url, {
        method: req.method,
        headers: req.headers,
        body: JSON.stringify({
          ...requestBody,
          _validatedAmount: numericAmount,
          _validatedUserId: userId,
          _validationTimestamp: new Date().toISOString()
        })
      });

      return await handler(newRequest);

    } catch (error) {
      console.error('[BalanceMiddleware] Validation error:', error);
      return NextResponse.json(
        { error: 'Balance validation system error' },
        { status: 500 }
      );
    }
  };
}

/**
 * Express-style middleware for use in API routes
 */
export async function validateBalance(
  req: NextRequest,
  options: BalanceValidationOptions = {}
): Promise<{
  success: boolean;
  error?: string;
  userId?: string;
  validatedAmount?: number;
  balanceInfo?: {
    available: number;
    held: number;
    current: number;
  };
}> {
  const {
    amountField = 'amount',
    transactionType = 'general'
  } = options;

  try {
    const supabase = createRouteHandlerClient({ cookies });

    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return {
        success: false,
        error: 'Authentication required'
      };
    }

    // Extract amount from request
    const body = await req.text();
    const requestBody = body ? JSON.parse(body) : {};
    const amount = parseFloat(requestBody[amountField]);

    if (isNaN(amount) || amount <= 0) {
      return {
        success: false,
        error: 'Invalid amount'
      };
    }

    // Validate balance
    const balanceResult = await FinancialSecurityService.validateBalance(
      user.id,
      amount,
      transactionType
    );

    if (!balanceResult.isValid) {
      return {
        success: false,
        error: balanceResult.error || 'Insufficient balance',
        userId: user.id,
        validatedAmount: amount,
        balanceInfo: {
          available: balanceResult.availableBalance || 0,
          held: balanceResult.heldBalance || 0,
          current: balanceResult.currentBalance
        }
      };
    }

    return {
      success: true,
      userId: user.id,
      validatedAmount: amount,
      balanceInfo: {
        available: balanceResult.availableBalance || 0,
        held: balanceResult.heldBalance || 0,
        current: balanceResult.currentBalance
      }
    };

  } catch (error) {
    console.error('[validateBalance] Error:', error);
    return {
      success: false,
      error: 'Balance validation system error'
    };
  }
}

/**
 * Helper function to extract validated data from request
 */
export function getValidatedTransactionData(req: NextRequest): {
  amount?: number;
  userId?: string;
  timestamp?: string;
} {
  try {
    // This assumes the request has been processed by withBalanceValidation middleware
    const url = new URL(req.url);
    return {
      amount: parseFloat(url.searchParams.get('_validatedAmount') || '0'),
      userId: url.searchParams.get('_validatedUserId') || undefined,
      timestamp: url.searchParams.get('_validationTimestamp') || undefined
    };
  } catch (error) {
    console.error('[getValidatedTransactionData] Error:', error);
    return {};
  }
}
