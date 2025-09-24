-- Secure delete function for TipHighlights
-- NOTE: Run this SQL manually. It is not executed automatically by the assistant.

-- This function deletes a highlight only if it belongs to the authenticated user.
-- It uses SECURITY DEFINER to avoid relying on API-layer session propagation while
-- still enforcing strict ownership via auth.uid().

CREATE OR REPLACE FUNCTION delete_tiphighlight(
  highlight_id UUID
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  _owner UUID;
  _deleted INTEGER;
BEGIN
  -- Verify the caller is authenticated
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '28000';
  END IF;

  -- Check ownership
  SELECT user_id INTO _owner
  FROM tiphighlights
  WHERE id = delete_tiphighlight.highlight_id;

  IF _owner IS NULL THEN
    RAISE EXCEPTION 'Highlight not found' USING ERRCODE = 'P0002';
  END IF;

  IF _owner <> auth.uid() THEN
    RAISE EXCEPTION 'Forbidden: not the owner' USING ERRCODE = '42501';
  END IF;

  -- Perform delete
  DELETE FROM tiphighlights
  WHERE id = delete_tiphighlight.highlight_id
    AND user_id = auth.uid();

  GET DIAGNOSTICS _deleted = ROW_COUNT;
  RETURN _deleted > 0;
END;
$$;

-- Limit execution to authenticated users only
REVOKE ALL ON FUNCTION delete_tiphighlight(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION delete_tiphighlight(UUID) TO anon, authenticated;


