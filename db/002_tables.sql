CREATE TABLE IF NOT EXISTS service_tables (
  id uuid PRIMARY KEY,
  number integer NOT NULL UNIQUE CHECK (number BETWEEN 1 AND 999),
  active boolean NOT NULL DEFAULT true,
  code uuid NOT NULL UNIQUE,
  tablet_code uuid UNIQUE
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS table_number integer;
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_fulfillment_check;
ALTER TABLE orders ADD CONSTRAINT orders_fulfillment_check CHECK (fulfillment IN ('pickup','delivery','table'));
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_check;
ALTER TABLE orders ADD CONSTRAINT orders_payment_check CHECK (payment IN ('pix','cash','card','onsite'));
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_table_details_check;
ALTER TABLE orders ADD CONSTRAINT orders_table_details_check CHECK (
  (fulfillment = 'table' AND table_number IS NOT NULL AND payment = 'onsite')
  OR (fulfillment <> 'table' AND table_number IS NULL AND payment <> 'onsite')
);
CREATE INDEX IF NOT EXISTS orders_service_queue_idx ON orders (created_at)
WHERE fulfillment = 'table' AND status IN ('received','confirmed','preparing','ready');
