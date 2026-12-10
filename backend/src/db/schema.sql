-- Production Order Dashboard schema (idempotent)

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  username      VARCHAR(64)  NOT NULL UNIQUE CHECK (char_length(trim(username)) > 0),
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS production_orders (
  id           SERIAL PRIMARY KEY,
  product_name VARCHAR(255) NOT NULL CHECK (char_length(trim(product_name)) > 0),
  quantity     INTEGER      NOT NULL CHECK (quantity > 0),
  status       VARCHAR(32)  NOT NULL DEFAULT 'Pending'
               CHECK (status IN ('Pending', 'In Progress', 'Completed')),
  due_date     DATE         NOT NULL,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Composite index matching ORDER BY due_date ASC, id DESC for unfiltered paginated scans
DROP INDEX IF EXISTS idx_production_orders_due_date;
CREATE INDEX IF NOT EXISTS idx_production_orders_due_date_id
  ON production_orders (due_date ASC, id DESC);

-- Composite index matching WHERE status = $1 ORDER BY due_date ASC, id DESC for filtered paginated scans
DROP INDEX IF EXISTS idx_production_orders_status;
CREATE INDEX IF NOT EXISTS idx_production_orders_status_due_date_id
  ON production_orders (status, due_date ASC, id DESC);
