-- Bujet MVP Schema — Step 2: Auth and Device Key
-- Run this in your Supabase SQL editor or via supabase migration CLI

-- 1. Device keys
CREATE TABLE IF NOT EXISTS device_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  public_key text NOT NULL,
  device_name text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, public_key)
);

ALTER TABLE device_keys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own device keys"
  ON device_keys
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 2. Families
CREATE TABLE IF NOT EXISTS families (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE families ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage their family"
  ON families
  FOR ALL
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());


-- 3. Family members
CREATE TABLE IF NOT EXISTS family_members (
  family_id uuid REFERENCES families(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role text CHECK (role IN ('owner', 'member')) NOT NULL DEFAULT 'member',
  joined_at timestamptz DEFAULT now(),
  PRIMARY KEY (family_id, user_id)
);

ALTER TABLE family_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage members"
  ON family_members
  FOR ALL
  USING (
    family_id IN (
      SELECT family_id FROM family_members WHERE user_id = auth.uid() AND role = 'owner'
    )
  )
  WITH CHECK (
    family_id IN (
      SELECT family_id FROM family_members WHERE user_id = auth.uid() AND role = 'owner'
    )
  );

CREATE POLICY "Members can read members"
  ON family_members
  FOR SELECT
  USING (
    family_id IN (
      SELECT family_id FROM family_members WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Members can read family"
  ON families
  FOR SELECT
  USING (
    id IN (
      SELECT family_id FROM family_members WHERE user_id = auth.uid()
    )
  );

-- 4. Family invites
CREATE TABLE IF NOT EXISTS family_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid REFERENCES families(id) ON DELETE CASCADE NOT NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '14 days',
  revoked_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE family_invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage invites"
  ON family_invites
  FOR ALL
  USING (
    family_id IN (
      SELECT family_id FROM family_members WHERE user_id = auth.uid() AND role = 'owner'
    )
  )
  WITH CHECK (
    family_id IN (
      SELECT family_id FROM family_members WHERE user_id = auth.uid() AND role = 'owner'
    )
  );

-- 5. Family join requests
CREATE TABLE IF NOT EXISTS family_join_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid REFERENCES families(id) ON DELETE CASCADE NOT NULL,
  invite_id uuid REFERENCES family_invites(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  device_key_id uuid REFERENCES device_keys(id) ON DELETE CASCADE,
  status text CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
  created_at timestamptz DEFAULT now(),
  decided_at timestamptz,
  UNIQUE(invite_id, user_id, device_key_id)
);

ALTER TABLE family_join_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users create own join requests"
  ON family_join_requests
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users read own join requests"
  ON family_join_requests
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Owners review join requests"
  ON family_join_requests
  FOR SELECT
  USING (
    family_id IN (
      SELECT family_id FROM family_members WHERE user_id = auth.uid() AND role = 'owner'
    )
  );

CREATE POLICY "Owners update join requests"
  ON family_join_requests
  FOR UPDATE
  USING (
    family_id IN (
      SELECT family_id FROM family_members WHERE user_id = auth.uid() AND role = 'owner'
    )
  )
  WITH CHECK (
    family_id IN (
      SELECT family_id FROM family_members WHERE user_id = auth.uid() AND role = 'owner'
    )
  );

-- 6. Family key shares
CREATE TABLE IF NOT EXISTS family_key_shares (
  family_id uuid REFERENCES families(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  device_key_id uuid REFERENCES device_keys(id) ON DELETE CASCADE NOT NULL,
  encrypted_family_key jsonb NOT NULL,
  created_at timestamptz DEFAULT now(),
  PRIMARY KEY (family_id, user_id, device_key_id)
);

ALTER TABLE family_key_shares ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage key shares"
  ON family_key_shares
  FOR ALL
  USING (
    family_id IN (
      SELECT family_id FROM family_members WHERE user_id = auth.uid() AND role = 'owner'
    )
  )
  WITH CHECK (
    family_id IN (
      SELECT family_id FROM family_members WHERE user_id = auth.uid() AND role = 'owner'
    )
  );

CREATE POLICY "Users read own key shares"
  ON family_key_shares
  FOR SELECT
  USING (auth.uid() = user_id);

-- 7. Expenses
CREATE TABLE IF NOT EXISTS expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id text UNIQUE,
  family_id uuid REFERENCES families(id) ON DELETE SET NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  amount numeric NOT NULL CHECK (amount >= 0),
  category text CHECK (category IN ('food', 'groceries', 'transport', 'bills', 'shopping', 'other')) NOT NULL DEFAULT 'other',
  created_day date NOT NULL,
  encrypted_item_data jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Family members insert expenses"
  ON expenses
  FOR INSERT
  WITH CHECK (
    (family_id IS NULL AND auth.uid() = user_id)
    OR
    (
      family_id IN (
        SELECT family_id FROM family_members WHERE user_id = auth.uid()
      )
      AND auth.uid() = user_id
    )
  );

CREATE POLICY "Family members read expenses"
  ON expenses
  FOR SELECT
  USING (
    (family_id IS NULL AND auth.uid() = user_id)
    OR
    (
      family_id IN (
        SELECT family_id FROM family_members WHERE user_id = auth.uid()
      )
    )
  );

-- 8. RPC: Get category totals for a date range
CREATE OR REPLACE FUNCTION get_category_totals(
  p_family_id uuid,
  p_start_day date,
  p_end_day date
)
RETURNS TABLE (category text, total numeric)
LANGUAGE sql
STABLE
AS $$
  SELECT e.category, SUM(e.amount)::numeric AS total
  FROM expenses e
  WHERE e.family_id = p_family_id
    AND e.created_day BETWEEN p_start_day AND p_end_day
  GROUP BY e.category
  ORDER BY total DESC;
$$;
