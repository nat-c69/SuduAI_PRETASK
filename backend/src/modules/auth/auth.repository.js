/**
 * Data access for the PostgreSQL `users` table.
 * @param {{ query: Function }} db
 */
export function createUserRepository(db) {
  return {
    async findByUsername(username) {
      const { rows } = await db.query(
        `SELECT id, username, password_hash, created_at
         FROM users
         WHERE LOWER(username) = LOWER($1)
         LIMIT 1`,
        [username],
      );
      if (!rows[0]) return null;
      return {
        id: rows[0].id,
        username: rows[0].username,
        passwordHash: rows[0].password_hash,
        createdAt:
          rows[0].created_at instanceof Date
            ? rows[0].created_at.toISOString()
            : rows[0].created_at,
      };
    },

    async create({ username, passwordHash }) {
      const { rows } = await db.query(
        `INSERT INTO users (username, password_hash)
         VALUES ($1, $2)
         RETURNING id, username, created_at`,
        [username, passwordHash],
      );
      return {
        id: rows[0].id,
        username: rows[0].username,
        createdAt:
          rows[0].created_at instanceof Date
            ? rows[0].created_at.toISOString()
            : rows[0].created_at,
      };
    },
  };
}
