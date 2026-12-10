-- Sample data: idempotent, safe to re-run without duplicating rows.

-- Default manager login: username "manager", password "manager123" (bcrypt, 10 salt rounds).
-- If "manager" was previously seeded with a non-bcrypt hash, upgrade it automatically.
INSERT INTO users (username, password_hash)
VALUES ('manager', '$2b$10$rAuK2j43e5DiguEpzlymBulKIQIy6WpJ2WO2gnBe1uVm5rW8FFVWu')
ON CONFLICT (username)
DO UPDATE SET password_hash = EXCLUDED.password_hash
WHERE users.password_hash NOT LIKE '$2%';

INSERT INTO production_orders (product_name, quantity, status, due_date)
SELECT v.product_name, v.quantity, v.status, v.due_date
FROM (VALUES
  ('CNC Aluminum Housing',     250,  'Pending',     CURRENT_DATE + 7),
  ('Steel Mounting Bracket',   1200, 'In Progress', CURRENT_DATE + 2),
  ('Precision Gear Shaft',     600,  'Pending',     CURRENT_DATE - 3),
  ('Hydraulic Pump Assembly',  40,   'Completed',   CURRENT_DATE - 2),
  ('Control Panel PCB',        500,  'Pending',     CURRENT_DATE + 14)
) AS v(product_name, quantity, status, due_date)
WHERE NOT EXISTS (SELECT 1 FROM production_orders);
