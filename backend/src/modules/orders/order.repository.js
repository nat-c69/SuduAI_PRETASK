/**
 * Data access for production orders. Only parameterized SQL lives here.
 *
 * @typedef {Object} Order
 * @property {number} id
 * @property {string} productName
 * @property {number} quantity
 * @property {'Pending'|'In Progress'|'Completed'} status
 * @property {string} dueDate     YYYY-MM-DD
 * @property {string} createdAt   ISO timestamp
 * @property {string} updatedAt   ISO timestamp
 */

const COLUMNS = 'id, product_name, quantity, status, due_date, created_at, updated_at';

/** Maps a snake_case DB row to the camelCase API shape. */
function toOrder(row) {
  return {
    id: row.id,
    productName: row.product_name,
    quantity: row.quantity,
    status: row.status,
    dueDate: row.due_date,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
  };
}

/**
 * @param {{ query: Function }} db A pg Pool (or anything with a compatible query method)
 */
export function createOrderRepository(db) {
  return {
    /**
     * Retrieves a single sorted page of orders (optionally filtered by status)
     * along with the matching total row count.
     * @param {{ limit: number, offset: number, status?: string | null }} query
     * @returns {Promise<{ items: Order[], total: number }>}
     */
    async findAll({ limit, offset, status = null }) {
      const hasStatus = Boolean(status);
      const listSql = hasStatus
        ? `SELECT ${COLUMNS}
           FROM production_orders
           WHERE status = $1
           ORDER BY due_date ASC, id DESC
           LIMIT $2 OFFSET $3`
        : `SELECT ${COLUMNS}
           FROM production_orders
           ORDER BY due_date ASC, id DESC
           LIMIT $1 OFFSET $2`;

      const listParams = hasStatus ? [status, limit, offset] : [limit, offset];
      const countSql = hasStatus
        ? 'SELECT COUNT(*)::int AS total FROM production_orders WHERE status = $1'
        : 'SELECT COUNT(*)::int AS total FROM production_orders';
      const countParams = hasStatus ? [status] : [];

      const [ordersResult, countResult] = await Promise.all([
        db.query(listSql, listParams),
        db.query(countSql, countParams),
      ]);

      return {
        items: ordersResult.rows.map(toOrder),
        total: countResult.rows[0].total,
      };
    },

    /** @returns {Promise<Order|null>} */
    async findById(id) {
      const { rows } = await db.query(
        `SELECT ${COLUMNS} FROM production_orders WHERE id = $1`,
        [id],
      );
      return rows[0] ? toOrder(rows[0]) : null;
    },

    /** @returns {Promise<Order>} */
    async create({ productName, quantity, dueDate, status }) {
      const { rows } = await db.query(
        `INSERT INTO production_orders (product_name, quantity, due_date, status)
         VALUES ($1, $2, $3, $4)
         RETURNING ${COLUMNS}`,
        [productName, quantity, dueDate, status],
      );
      return toOrder(rows[0]);
    },

    /**
     * Updates status and/or due_date on an existing, non-Completed order.
     * Completed orders are read-only, so they are never matched by this UPDATE.
     * @param {number} id
     * @param {{ status?: string, dueDate?: string }} fields
     * @returns {Promise<Order|null>} null when the order is missing or Completed
     */
    async update(id, { status, dueDate }) {
      const sets = [];
      const params = [];

      if (status !== undefined) {
        params.push(status);
        sets.push(`status = $${params.length}`);
      }
      if (dueDate !== undefined) {
        params.push(dueDate);
        sets.push(`due_date = $${params.length}`);
      }
      sets.push('updated_at = NOW()');
      params.push(id);

      const { rows } = await db.query(
        `UPDATE production_orders
         SET ${sets.join(', ')}
         WHERE id = $${params.length} AND status <> 'Completed'
         RETURNING ${COLUMNS}`,
        params,
      );
      return rows[0] ? toOrder(rows[0]) : null;
    },
  };
}
