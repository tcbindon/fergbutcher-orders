/*
# Create item name groups (Production List)

1. Purpose
   Stores how staff want hand-typed order item names treated on the read-only
   Production List. It is completely separate from orders: orders live on the
   SiteGround API and are never read or changed by this table.

2. New Tables
   - `item_name_groups`
     - `id` (uuid, primary key)
     - `kind` (text, 'alias' or 'distinct')
         'alias'    : `source_name` should be counted under `target_name`
         'distinct' : `source_name` and `target_name` are genuinely different
                      items, so stop suggesting them as similar
     - `source_name` (text, normalised: trimmed, lowercase, single spaces)
     - `target_name` (text; for alias the display name chosen by staff,
                      for distinct the other normalised name)
     - `created_at`, `updated_at` (timestamptz)

3. Security
   - RLS enabled, deny-by-default: no policies for anon or authenticated.
   - The browser never talks to this table directly. It is reached only
     through the Netlify function `item-groups`, which uses the service role.
   - Grants: SELECT, INSERT, UPDATE, DELETE to service_role only.

4. Notes
   1. A name can only be an alias of one group (partial unique index).
   2. Distinct pairs are stored once with the names in sorted order.
*/

CREATE TABLE IF NOT EXISTS item_name_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('alias', 'distinct')),
  source_name text NOT NULL CHECK (length(source_name) BETWEEN 1 AND 200),
  target_name text NOT NULL CHECK (length(target_name) BETWEEN 1 AND 200),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS item_name_groups_alias_source_idx
  ON item_name_groups (source_name) WHERE kind = 'alias';

CREATE UNIQUE INDEX IF NOT EXISTS item_name_groups_distinct_pair_idx
  ON item_name_groups (source_name, target_name) WHERE kind = 'distinct';

ALTER TABLE item_name_groups ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON item_name_groups FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON item_name_groups TO service_role;
