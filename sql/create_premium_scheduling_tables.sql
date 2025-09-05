-- Premium Post Scheduling and Time-Limited Offers
-- This script creates tables for scheduling premium posts and managing time-limited offers

-- =============================================
-- 1. ADD SCHEDULING FIELDS TO POSTS TABLE
-- =============================================

-- Add scheduling and offer fields to existing posts table
ALTER TABLE posts 
ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS offer_type TEXT CHECK (offer_type IN ('none', 'early_bird', 'flash_sale', 'limited_time')),
ADD COLUMN IF NOT EXISTS original_price DECIMAL(5,2),
ADD COLUMN IF NOT EXISTS discount_percentage INTEGER DEFAULT 0 CHECK (discount_percentage >= 0 AND discount_percentage <= 100),
ADD COLUMN IF NOT EXISTS offer_starts_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS offer_ends_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS is_scheduled BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS is_offer_active BOOLEAN DEFAULT FALSE;

-- Add comments for new columns
COMMENT ON COLUMN posts.scheduled_at IS 'When the post should be published (for scheduled posts)';
COMMENT ON COLUMN posts.expires_at IS 'When the post should expire (for time-limited posts)';
COMMENT ON COLUMN posts.offer_type IS 'Type of promotional offer: none, early_bird, flash_sale, limited_time';
COMMENT ON COLUMN posts.original_price IS 'Original price before any discount (for offers)';
COMMENT ON COLUMN posts.discount_percentage IS 'Discount percentage (0-100) for promotional offers';
COMMENT ON COLUMN posts.offer_starts_at IS 'When the promotional offer starts';
COMMENT ON COLUMN posts.offer_ends_at IS 'When the promotional offer ends';
COMMENT ON COLUMN posts.is_scheduled IS 'Whether this post is scheduled for future publication';
COMMENT ON COLUMN posts.is_offer_active IS 'Whether this post currently has an active promotional offer';

-- =============================================
-- 2. CREATE SCHEDULED POSTS TABLE
-- =============================================

CREATE TABLE IF NOT EXISTS scheduled_posts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    scheduled_at TIMESTAMPTZ NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'published', 'cancelled', 'failed')),
    publish_attempts INTEGER DEFAULT 0,
    last_attempt_at TIMESTAMPTZ,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 3. CREATE TIME-LIMITED OFFERS TABLE
-- =============================================

CREATE TABLE IF NOT EXISTS time_limited_offers (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    offer_type TEXT NOT NULL CHECK (offer_type IN ('early_bird', 'flash_sale', 'limited_time')),
    original_price DECIMAL(5,2) NOT NULL,
    discounted_price DECIMAL(5,2) NOT NULL,
    discount_percentage INTEGER NOT NULL CHECK (discount_percentage >= 0 AND discount_percentage <= 100),
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
    purchases_count INTEGER DEFAULT 0,
    revenue_generated DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 4. CREATE OFFER PURCHASES TRACKING TABLE
-- =============================================

CREATE TABLE IF NOT EXISTS offer_purchases (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    offer_id UUID NOT NULL REFERENCES time_limited_offers(id) ON DELETE CASCADE,
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    buyer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    original_price DECIMAL(5,2) NOT NULL,
    discounted_price DECIMAL(5,2) NOT NULL,
    savings_amount DECIMAL(5,2) NOT NULL,
    purchased_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 5. CREATE INDEXES FOR PERFORMANCE
-- =============================================

-- Posts table indexes
CREATE INDEX IF NOT EXISTS idx_posts_scheduled_at ON posts(scheduled_at) WHERE scheduled_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_posts_expires_at ON posts(expires_at) WHERE expires_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_posts_offer_active ON posts(is_offer_active) WHERE is_offer_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_posts_offer_ends ON posts(offer_ends_at) WHERE offer_ends_at IS NOT NULL;

-- Scheduled posts indexes
CREATE INDEX IF NOT EXISTS idx_scheduled_posts_scheduled_at ON scheduled_posts(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_scheduled_posts_status ON scheduled_posts(status);
CREATE INDEX IF NOT EXISTS idx_scheduled_posts_user_id ON scheduled_posts(user_id);

-- Time-limited offers indexes
CREATE INDEX IF NOT EXISTS idx_offers_post_id ON time_limited_offers(post_id);
CREATE INDEX IF NOT EXISTS idx_offers_user_id ON time_limited_offers(user_id);
CREATE INDEX IF NOT EXISTS idx_offers_status ON time_limited_offers(status);
CREATE INDEX IF NOT EXISTS idx_offers_ends_at ON time_limited_offers(ends_at);
CREATE INDEX IF NOT EXISTS idx_offers_starts_at ON time_limited_offers(starts_at);

-- Offer purchases indexes
CREATE INDEX IF NOT EXISTS idx_offer_purchases_offer_id ON offer_purchases(offer_id);
CREATE INDEX IF NOT EXISTS idx_offer_purchases_buyer_id ON offer_purchases(buyer_id);
CREATE INDEX IF NOT EXISTS idx_offer_purchases_post_id ON offer_purchases(post_id);

-- =============================================
-- 6. CREATE RLS POLICIES
-- =============================================

-- Scheduled posts RLS
ALTER TABLE scheduled_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own scheduled posts" ON scheduled_posts
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own scheduled posts" ON scheduled_posts
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own scheduled posts" ON scheduled_posts
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own scheduled posts" ON scheduled_posts
    FOR DELETE USING (auth.uid() = user_id);

-- Time-limited offers RLS
ALTER TABLE time_limited_offers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active offers" ON time_limited_offers
    FOR SELECT USING (status = 'active');

CREATE POLICY "Users can view their own offers" ON time_limited_offers
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own offers" ON time_limited_offers
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own offers" ON time_limited_offers
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own offers" ON time_limited_offers
    FOR DELETE USING (auth.uid() = user_id);

-- Offer purchases RLS
ALTER TABLE offer_purchases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own purchases" ON offer_purchases
    FOR SELECT USING (auth.uid() = buyer_id);

CREATE POLICY "Users can insert their own purchases" ON offer_purchases
    FOR INSERT WITH CHECK (auth.uid() = buyer_id);

CREATE POLICY "Post creators can view purchases of their offers" ON offer_purchases
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM posts 
            WHERE posts.id = offer_purchases.post_id 
            AND posts.user_id = auth.uid()
        )
    );

-- =============================================
-- 7. CREATE FUNCTIONS FOR AUTOMATION
-- =============================================

-- Function to publish scheduled posts
CREATE OR REPLACE FUNCTION publish_scheduled_posts()
RETURNS void AS $$
BEGIN
    -- Update posts that are scheduled and ready to publish
    UPDATE posts 
    SET 
        is_scheduled = FALSE,
        scheduled_at = NULL,
        created_at = NOW()
    WHERE 
        is_scheduled = TRUE 
        AND scheduled_at <= NOW()
        AND scheduled_at IS NOT NULL;

    -- Update scheduled_posts status
    UPDATE scheduled_posts 
    SET 
        status = 'published',
        updated_at = NOW()
    WHERE 
        status = 'pending' 
        AND scheduled_at <= NOW()
        AND EXISTS (
            SELECT 1 FROM posts 
            WHERE posts.id = scheduled_posts.post_id 
            AND posts.is_scheduled = FALSE
        );
END;
$$ LANGUAGE plpgsql;

-- Function to expire time-limited offers
CREATE OR REPLACE FUNCTION expire_time_limited_offers()
RETURNS void AS $$
BEGIN
    -- Update posts with expired offers
    UPDATE posts 
    SET 
        is_offer_active = FALSE,
        pay_per_post_price = original_price,
        offer_type = 'none',
        offer_ends_at = NULL
    WHERE 
        is_offer_active = TRUE 
        AND offer_ends_at <= NOW()
        AND offer_ends_at IS NOT NULL;

    -- Update time_limited_offers status
    UPDATE time_limited_offers 
    SET 
        status = 'expired',
        updated_at = NOW()
    WHERE 
        status = 'active' 
        AND ends_at <= NOW();
END;
$$ LANGUAGE plpgsql;

-- Function to start time-limited offers
CREATE OR REPLACE FUNCTION start_time_limited_offers()
RETURNS void AS $$
BEGIN
    -- Update posts with offers that should start
    UPDATE posts 
    SET 
        is_offer_active = TRUE,
        pay_per_post_price = (
            SELECT discounted_price 
            FROM time_limited_offers 
            WHERE time_limited_offers.post_id = posts.id 
            AND time_limited_offers.status = 'active'
            LIMIT 1
        )
    WHERE 
        offer_starts_at <= NOW() 
        AND offer_starts_at IS NOT NULL
        AND is_offer_active = FALSE
        AND EXISTS (
            SELECT 1 FROM time_limited_offers 
            WHERE time_limited_offers.post_id = posts.id 
            AND time_limited_offers.status = 'active'
        );
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- 8. CREATE TRIGGERS FOR AUTOMATIC UPDATES
-- =============================================

-- Trigger to automatically create scheduled_posts record
CREATE OR REPLACE FUNCTION create_scheduled_post_record()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.is_scheduled = TRUE AND NEW.scheduled_at IS NOT NULL THEN
        INSERT INTO scheduled_posts (post_id, user_id, scheduled_at)
        VALUES (NEW.id, NEW.user_id, NEW.scheduled_at)
        ON CONFLICT (post_id) DO UPDATE SET
            scheduled_at = NEW.scheduled_at,
            status = 'pending',
            updated_at = NOW();
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_create_scheduled_post_record
    AFTER INSERT OR UPDATE ON posts
    FOR EACH ROW
    EXECUTE FUNCTION create_scheduled_post_record();

-- Trigger to automatically create time_limited_offers record
CREATE OR REPLACE FUNCTION create_time_limited_offer_record()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.offer_type != 'none' AND NEW.offer_starts_at IS NOT NULL AND NEW.offer_ends_at IS NOT NULL THEN
        INSERT INTO time_limited_offers (
            post_id, 
            user_id, 
            offer_type, 
            original_price, 
            discounted_price, 
            discount_percentage, 
            starts_at, 
            ends_at
        )
        VALUES (
            NEW.id, 
            NEW.user_id, 
            NEW.offer_type, 
            NEW.original_price, 
            NEW.pay_per_post_price, 
            NEW.discount_percentage, 
            NEW.offer_starts_at, 
            NEW.offer_ends_at
        )
        ON CONFLICT (post_id) DO UPDATE SET
            offer_type = NEW.offer_type,
            original_price = NEW.original_price,
            discounted_price = NEW.pay_per_post_price,
            discount_percentage = NEW.discount_percentage,
            starts_at = NEW.offer_starts_at,
            ends_at = NEW.offer_ends_at,
            status = 'active',
            updated_at = NOW();
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_create_time_limited_offer_record
    AFTER INSERT OR UPDATE ON posts
    FOR EACH ROW
    EXECUTE FUNCTION create_time_limited_offer_record();

-- =============================================
-- 9. GRANT PERMISSIONS
-- =============================================

GRANT ALL ON scheduled_posts TO authenticated;
GRANT ALL ON time_limited_offers TO authenticated;
GRANT ALL ON offer_purchases TO authenticated;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION publish_scheduled_posts() TO authenticated;
GRANT EXECUTE ON FUNCTION expire_time_limited_offers() TO authenticated;
GRANT EXECUTE ON FUNCTION start_time_limited_offers() TO authenticated;
