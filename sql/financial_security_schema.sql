-- Financial Security Database Schema
-- Creates tables required for comprehensive financial transaction security

-- Enhanced financial transactions table with security features
CREATE TABLE IF NOT EXISTS financial_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    recipient_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
    transaction_type TEXT NOT NULL CHECK (transaction_type IN (
        'tip', 'subscription', 'coin_purchase', 'premium_unlock', 
        'refund', 'withdrawal', 'hold', 'release'
    )),
    description TEXT DEFAULT '',
    metadata JSONB DEFAULT '{}',
    reference_id TEXT, -- External reference (e.g., Stripe payment ID)
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending', 'processing', 'completed', 'failed', 'cancelled', 'disputed'
    )),
    risk_score INTEGER DEFAULT 0 CHECK (risk_score >= 0 AND risk_score <= 100),
    requires_manual_review BOOLEAN DEFAULT FALSE,
    reviewed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transaction ledger for double-entry bookkeeping
CREATE TABLE IF NOT EXISTS transaction_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID REFERENCES financial_transactions(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    account_type TEXT NOT NULL CHECK (account_type IN (
        'user_wallet', 'platform_revenue', 'escrow', 'refund_reserve'
    )),
    debit_amount DECIMAL(10,2) DEFAULT 0 CHECK (debit_amount >= 0),
    credit_amount DECIMAL(10,2) DEFAULT 0 CHECK (credit_amount >= 0),
    balance_after DECIMAL(10,2) NOT NULL,
    description TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT single_entry_type CHECK (
        (debit_amount > 0 AND credit_amount = 0) OR 
        (debit_amount = 0 AND credit_amount > 0)
    )
);

-- Balance holds for pending transactions
CREATE TABLE IF NOT EXISTS balance_holds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN (
        'active', 'released', 'expired', 'consumed'
    )),
    reference_id UUID, -- Link to transaction or other entity
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '1 hour')
);

-- Transaction audit log for immutable records
CREATE TABLE IF NOT EXISTS transaction_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID, -- May reference deleted transactions
    action TEXT NOT NULL,
    user_id UUID, -- May reference deleted users
    admin_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    details JSONB DEFAULT '{}',
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() -- Immutable timestamp
);

-- Security events for monitoring
CREATE TABLE IF NOT EXISTS security_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID, -- May reference deleted users
    event_type TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    details JSONB DEFAULT '{}',
    resolved BOOLEAN DEFAULT FALSE,
    resolved_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    resolved_at TIMESTAMPTZ,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Manual review queue for flagged transactions
CREATE TABLE IF NOT EXISTS manual_review_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID REFERENCES financial_transactions(id) ON DELETE SET NULL,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    risk_score INTEGER NOT NULL CHECK (risk_score >= 0 AND risk_score <= 100),
    reasons TEXT[] DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending', 'reviewing', 'approved', 'rejected', 'escalated'
    )),
    priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN (
        'low', 'medium', 'high', 'urgent'
    )),
    assigned_to UUID REFERENCES profiles(id) ON DELETE SET NULL,
    notes TEXT DEFAULT '',
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transaction limits tracking
CREATE TABLE IF NOT EXISTS transaction_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    period_type TEXT NOT NULL CHECK (period_type IN ('daily', 'weekly', 'monthly')),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    total_spent DECIMAL(10,2) DEFAULT 0 CHECK (total_spent >= 0),
    transaction_count INTEGER DEFAULT 0 CHECK (transaction_count >= 0),
    limit_amount DECIMAL(10,2) NOT NULL CHECK (limit_amount >= 0),
    limit_exceeded BOOLEAN GENERATED ALWAYS AS (total_spent > limit_amount) STORED,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, period_type, period_start)
);

-- Add held_balance column to profiles if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' AND column_name = 'held_balance'
    ) THEN
        ALTER TABLE profiles ADD COLUMN held_balance DECIMAL(10,2) DEFAULT 0 CHECK (held_balance >= 0);
    END IF;
END $$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_financial_transactions_sender ON financial_transactions(sender_id);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_recipient ON financial_transactions(recipient_id);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_created_at ON financial_transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_status ON financial_transactions(status);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_type ON financial_transactions(transaction_type);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_review ON financial_transactions(requires_manual_review) WHERE requires_manual_review = TRUE;

CREATE INDEX IF NOT EXISTS idx_transaction_ledger_transaction ON transaction_ledger(transaction_id);
CREATE INDEX IF NOT EXISTS idx_transaction_ledger_user ON transaction_ledger(user_id);
CREATE INDEX IF NOT EXISTS idx_transaction_ledger_created_at ON transaction_ledger(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_balance_holds_user ON balance_holds(user_id);
CREATE INDEX IF NOT EXISTS idx_balance_holds_status ON balance_holds(status);
CREATE INDEX IF NOT EXISTS idx_balance_holds_expires_at ON balance_holds(expires_at) WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_audit_log_transaction ON transaction_audit_log(transaction_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_user ON transaction_audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON transaction_audit_log(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_security_events_user ON security_events(user_id);
CREATE INDEX IF NOT EXISTS idx_security_events_type ON security_events(event_type);
CREATE INDEX IF NOT EXISTS idx_security_events_severity ON security_events(severity);
CREATE INDEX IF NOT EXISTS idx_security_events_created_at ON security_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_events_unresolved ON security_events(resolved, severity) WHERE resolved = FALSE;

CREATE INDEX IF NOT EXISTS idx_manual_review_status ON manual_review_queue(status);
CREATE INDEX IF NOT EXISTS idx_manual_review_priority ON manual_review_queue(priority, created_at);
CREATE INDEX IF NOT EXISTS idx_manual_review_assigned ON manual_review_queue(assigned_to) WHERE assigned_to IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_transaction_limits_user_period ON transaction_limits(user_id, period_type, period_start);
CREATE INDEX IF NOT EXISTS idx_transaction_limits_exceeded ON transaction_limits(limit_exceeded) WHERE limit_exceeded = TRUE;

-- Create updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers to relevant tables
DROP TRIGGER IF EXISTS update_financial_transactions_updated_at ON financial_transactions;
CREATE TRIGGER update_financial_transactions_updated_at
    BEFORE UPDATE ON financial_transactions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_balance_holds_updated_at ON balance_holds;
CREATE TRIGGER update_balance_holds_updated_at
    BEFORE UPDATE ON balance_holds
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_manual_review_queue_updated_at ON manual_review_queue;
CREATE TRIGGER update_manual_review_queue_updated_at
    BEFORE UPDATE ON manual_review_queue
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_transaction_limits_updated_at ON transaction_limits;
CREATE TRIGGER update_transaction_limits_updated_at
    BEFORE UPDATE ON transaction_limits
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE financial_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE balance_holds ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE manual_review_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_limits ENABLE ROW LEVEL SECURITY;

-- RLS Policies for financial_transactions
CREATE POLICY "Users can view own transactions" ON financial_transactions
    FOR SELECT USING (
        auth.uid() = sender_id OR 
        auth.uid() = recipient_id OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
    );

CREATE POLICY "System can insert transactions" ON financial_transactions
    FOR INSERT WITH CHECK (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid()) OR
        auth.role() = 'service_role'
    );

CREATE POLICY "Admins can update transactions" ON financial_transactions
    FOR UPDATE USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE) OR
        auth.role() = 'service_role'
    );

-- RLS Policies for transaction_ledger
CREATE POLICY "Users can view own ledger entries" ON transaction_ledger
    FOR SELECT USING (
        auth.uid() = user_id OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
    );

CREATE POLICY "System can manage ledger entries" ON transaction_ledger
    FOR ALL USING (auth.role() = 'service_role');

-- RLS Policies for balance_holds
CREATE POLICY "Users can view own holds" ON balance_holds
    FOR SELECT USING (
        auth.uid() = user_id OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
    );

CREATE POLICY "System can manage holds" ON balance_holds
    FOR ALL USING (auth.role() = 'service_role');

-- RLS Policies for transaction_audit_log
CREATE POLICY "Admins can view audit logs" ON transaction_audit_log
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
    );

CREATE POLICY "System can insert audit logs" ON transaction_audit_log
    FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- RLS Policies for security_events
CREATE POLICY "Admins can manage security events" ON security_events
    FOR ALL USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
    );

CREATE POLICY "System can insert security events" ON security_events
    FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- RLS Policies for manual_review_queue
CREATE POLICY "Admins can manage review queue" ON manual_review_queue
    FOR ALL USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
    );

-- RLS Policies for transaction_limits
CREATE POLICY "Users can view own limits" ON transaction_limits
    FOR SELECT USING (
        auth.uid() = user_id OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
    );

CREATE POLICY "System can manage limits" ON transaction_limits
    FOR ALL USING (auth.role() = 'service_role');
