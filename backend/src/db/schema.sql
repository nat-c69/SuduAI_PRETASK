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
