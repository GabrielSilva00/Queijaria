CREATE TABLE IF NOT EXISTS settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  value jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  slug text NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY,
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  name text NOT NULL,
  description text NOT NULL,
  image text NOT NULL,
  active boolean NOT NULL,
  available boolean NOT NULL,
  featured boolean NOT NULL,
  demo boolean NOT NULL DEFAULT false,
  variants jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS products_category_idx ON products(category_id);
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY,
  number bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  token_hash text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  demo boolean NOT NULL DEFAULT false,
  status text NOT NULL CHECK (status IN ('received','confirmed','preparing','ready','out','completed','cancelled')),
  customer jsonb NOT NULL,
  fulfillment text NOT NULL CHECK (fulfillment IN ('pickup','delivery')),
  address jsonb,
  payment text NOT NULL CHECK (payment IN ('pix','cash','card')),
  items jsonb NOT NULL,
  notes text NOT NULL,
  subtotal integer NOT NULL CHECK (subtotal >= 0),
  fee integer NOT NULL CHECK (fee >= 0),
  discount integer NOT NULL DEFAULT 0 CHECK (discount >= 0),
  total integer NOT NULL CHECK (total >= 0 AND total = subtotal + fee - discount),
  history jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS orders_created_idx ON orders(created_at DESC);
CREATE TABLE IF NOT EXISTS admins (
  id uuid PRIMARY KEY,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  demo boolean NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  admin_id uuid NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS rate_limits (
  key text PRIMARY KEY,
  expires_at timestamptz NOT NULL,
  hits integer NOT NULL
);
