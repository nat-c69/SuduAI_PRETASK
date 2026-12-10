/** Allowed production order statuses (must match the DB CHECK constraint). */
export const ORDER_STATUSES = Object.freeze(['Pending', 'In Progress', 'Completed']);

export const DEFAULT_ORDER_STATUS = 'Pending';

export const PRODUCT_NAME_MAX_LENGTH = 255;

/** Upper bound of a PostgreSQL INTEGER column. */
export const QUANTITY_MAX = 2_147_483_647;

/** Pagination defaults and safety bounds for GET /api/orders. */
export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;
