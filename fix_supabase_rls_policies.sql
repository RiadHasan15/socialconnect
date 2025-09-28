-- Supabase RLS policies for subscriptions and conversion_events

-- Enable RLS for subscriptions table
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

-- Allow users to select (read) their own subscriptions (as subscriber or creator)
CREATE POLICY "Allow select for own subscriptions"
ON public.subscriptions
FOR SELECT
USING (
  auth.uid() = subscriber_id OR auth.uid() = creator_id
);

-- (Optional) Allow users to insert their own subscriptions
CREATE POLICY "Allow insert for self"
ON public.subscriptions
FOR INSERT
WITH CHECK (
  auth.uid() = subscriber_id
);

-- (Optional) Allow users to update their own subscriptions
CREATE POLICY "Allow update for self"
ON public.subscriptions
FOR UPDATE
USING (
  auth.uid() = subscriber_id
);

-- Enable RLS for conversion_events table
ALTER TABLE public.conversion_events ENABLE ROW LEVEL SECURITY;

-- Allow select for authenticated users
CREATE POLICY "Allow select for authenticated"
ON public.conversion_events
FOR SELECT
USING (
  auth.uid() IS NOT NULL
);

-- Allow insert for authenticated users
CREATE POLICY "Allow insert for authenticated"
ON public.conversion_events
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL
);
