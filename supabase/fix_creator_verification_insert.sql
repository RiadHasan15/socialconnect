-- =============================================
-- Fix Creator Verification Insert Function
-- This creates a secure function to handle creator verification requests
-- =============================================

-- Create a function to safely insert creator verification requests
CREATE OR REPLACE FUNCTION request_creator_verification(
    p_user_id UUID,
    p_username TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
    verification_id UUID;
    existing_count INTEGER;
    result JSON;
BEGIN
    -- Check if user is authenticated and matches the user_id
    IF auth.uid() IS NULL OR auth.uid() != p_user_id THEN
        RETURN json_build_object(
            'success', false,
            'message', 'Unauthorized: User ID does not match authenticated user'
        );
    END IF;
    
    -- Check if user already has a pending verification
    SELECT COUNT(*) INTO existing_count
    FROM creator_verifications
    WHERE user_id = p_user_id AND status = 'pending';
    
    IF existing_count > 0 THEN
        RETURN json_build_object(
            'success', false,
            'message', 'You already have a pending verification request'
        );
    END IF;
    
    -- Insert the verification request
    INSERT INTO creator_verifications (
        user_id,
        status,
        submitted_at,
        verification_documents,
        business_info,
        personal_info
    ) VALUES (
        p_user_id,
        'pending',
        NOW(),
        '[]'::jsonb,
        '{}'::jsonb,
        json_build_object('username', COALESCE(p_username, ''))
    ) RETURNING id INTO verification_id;
    
    -- Update user's creator mode status
    UPDATE profiles 
    SET creator_mode_status = 'pending'
    WHERE id = p_user_id;
    
    -- Return success
    RETURN json_build_object(
        'success', true,
        'message', 'Verification request submitted successfully',
        'verification_id', verification_id
    );
    
EXCEPTION
    WHEN OTHERS THEN
        RETURN json_build_object(
            'success', false,
            'message', 'Failed to submit verification request: ' || SQLERRM
        );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION request_creator_verification(UUID, TEXT) TO authenticated;

-- Create a function to check verification status
CREATE OR REPLACE FUNCTION get_user_verification_status(p_user_id UUID)
RETURNS JSON AS $$
DECLARE
    verification_record RECORD;
    result JSON;
BEGIN
    -- Check if user is authenticated and matches the user_id
    IF auth.uid() IS NULL OR auth.uid() != p_user_id THEN
        RETURN json_build_object(
            'success', false,
            'message', 'Unauthorized: User ID does not match authenticated user'
        );
    END IF;
    
    -- Get the latest verification record
    SELECT * INTO verification_record
    FROM creator_verifications
    WHERE user_id = p_user_id
    ORDER BY submitted_at DESC
    LIMIT 1;
    
    IF NOT FOUND THEN
        RETURN json_build_object(
            'success', true,
            'has_verification', false,
            'status', 'none'
        );
    END IF;
    
    RETURN json_build_object(
        'success', true,
        'has_verification', true,
        'status', verification_record.status,
        'submitted_at', verification_record.submitted_at,
        'reviewed_at', verification_record.reviewed_at,
        'review_notes', verification_record.review_notes
    );
    
EXCEPTION
    WHEN OTHERS THEN
        RETURN json_build_object(
            'success', false,
            'message', 'Failed to get verification status: ' || SQLERRM
        );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_user_verification_status(UUID) TO authenticated;

-- Create a function for admins to review verifications
CREATE OR REPLACE FUNCTION admin_review_verification(
    p_verification_id UUID,
    p_status TEXT,
    p_review_notes TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
    verification_record RECORD;
    result JSON;
BEGIN
    -- Check if user is admin
    IF NOT EXISTS(
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() AND is_admin = TRUE
    ) THEN
        RETURN json_build_object(
            'success', false,
            'message', 'Unauthorized: Admin access required'
        );
    END IF;
    
    -- Validate status
    IF p_status NOT IN ('approved', 'denied') THEN
        RETURN json_build_object(
            'success', false,
            'message', 'Invalid status. Must be approved or denied'
        );
    END IF;
    
    -- Get the verification record
    SELECT * INTO verification_record
    FROM creator_verifications
    WHERE id = p_verification_id;
    
    IF NOT FOUND THEN
        RETURN json_build_object(
            'success', false,
            'message', 'Verification not found'
        );
    END IF;
    
    -- Update the verification
    UPDATE creator_verifications
    SET 
        status = p_status,
        reviewed_at = NOW(),
        reviewer_id = auth.uid(),
        review_notes = p_review_notes
    WHERE id = p_verification_id;
    
    -- Update user's profile
    UPDATE profiles
    SET 
        creator_mode_status = CASE 
            WHEN p_status = 'approved' THEN 'approved'
            ELSE 'off'
        END,
        is_creator = (p_status = 'approved')
    WHERE id = verification_record.user_id;
    
    RETURN json_build_object(
        'success', true,
        'message', 'Verification ' || p_status || ' successfully'
    );
    
EXCEPTION
    WHEN OTHERS THEN
        RETURN json_build_object(
            'success', false,
            'message', 'Failed to review verification: ' || SQLERRM
        );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users (admins)
GRANT EXECUTE ON FUNCTION admin_review_verification(UUID, TEXT, TEXT) TO authenticated;
