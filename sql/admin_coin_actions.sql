-- Create admin_coin_actions table for logging admin coin management actions
CREATE TABLE IF NOT EXISTS public.admin_coin_actions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    admin_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    action TEXT NOT NULL CHECK (action IN ('add', 'deduct')),
    amount INTEGER NOT NULL CHECK (amount > 0),
    reason TEXT NOT NULL,
    previous_balance INTEGER NOT NULL DEFAULT 0,
    new_balance INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Add RLS policies
ALTER TABLE public.admin_coin_actions ENABLE ROW LEVEL SECURITY;

-- Only admins can read admin coin actions
CREATE POLICY "admins_can_read_admin_coin_actions" ON public.admin_coin_actions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND is_admin = true
        )
    );

-- Only admins can insert admin coin actions
CREATE POLICY "admins_can_insert_admin_coin_actions" ON public.admin_coin_actions
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND is_admin = true
        )
    );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_admin_coin_actions_user_id ON public.admin_coin_actions(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_coin_actions_admin_id ON public.admin_coin_actions(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_coin_actions_created_at ON public.admin_coin_actions(created_at DESC);
