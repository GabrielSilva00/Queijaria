ALTER TABLE service_tables ADD COLUMN IF NOT EXISTS visit_id uuid;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS table_visit_id uuid;

-- Keep open orders from before this migration with the current table visit.
UPDATE service_tables AS t
SET visit_id = t.id
WHERE t.visit_id IS NULL AND EXISTS (
  SELECT 1 FROM orders AS o WHERE o.table_number = t.number AND o.table_visit_id IS NULL
  AND o.status NOT IN ('completed', 'cancelled')
);

UPDATE orders AS o
SET table_visit_id = t.visit_id
FROM service_tables AS t
WHERE o.table_number = t.number AND o.table_visit_id IS NULL
AND o.status NOT IN ('completed', 'cancelled') AND t.visit_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS orders_table_visit_idx ON orders (table_visit_id) WHERE table_visit_id IS NOT NULL;
