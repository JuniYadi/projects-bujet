-- Bujet MVP RLS Fix — Step 2: Allow first-owner bootstrap and invite lookup
-- Run this after 0001_mvp_schema.sql in your Supabase SQL editor.

-- 1. Allow a user who just created a family to insert their own owner membership row.
--    The existing "Owners manage members" policy covers owner management AFTER
--    the first member row exists, but it cannot allow the bootstrap insert because
--    it checks that the user is already a member with role='owner'.
DROP POLICY IF EXISTS "Users insert own owner membership for owned family" ON family_members;
CREATE POLICY "Users insert own owner membership for owned family"
  ON family_members
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND role = 'owner'
    AND family_id IN (
      SELECT id FROM families WHERE owner_id = auth.uid()
    )
  );

-- 2. Allow any authenticated user to look up an invite by id (e.g. from an invite link)
--    without exposing any key material. The invite must not be revoked and must not be expired.
--    This lets a non-owner read invite details to know which family they would join.
DROP POLICY IF EXISTS "Authenticated users read active invites" ON family_invites;
CREATE POLICY "Authenticated users read active invites"
  ON family_invites
  FOR SELECT
  USING (
    auth.role() = 'authenticated'
    AND revoked_at IS NULL
    AND expires_at > now()
  );
