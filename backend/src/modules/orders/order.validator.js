import { AppError } from '../../utils/AppError.js';
import {
  DEFAULT_LIMIT,
  DEFAULT_PAGE,
  MAX_LIMIT,
  ORDER_STATUSES,
  PRODUCT_NAME_MAX_LENGTH,
  QUANTITY_MAX,
} from './order.constants.js';
import { toLocalIsoDate } from './priorityScorer.js';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** True when value is a real calendar date in YYYY-MM-DD format. */
function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function throwIfErrors(details) {
  if (Object.keys(details).length > 0) {
    throw AppError.validation('Invalid request data.', details);
  }
}

/**
 * Validates and normalizes query parameters for GET /api/orders.
 * @param {Record<string, unknown>} query
 * @returns {{ page: number, limit: number, status: string | null }}
 */
export function validateListOrdersQuery(query) {
  const rawPage = query?.page;
  const rawLimit = query?.limit;
  const rawStatus = query?.status;
  const details = {};

  let page = DEFAULT_PAGE;
  if (rawPage !== undefined && rawPage !== '') {
    const parsedPage = Number(rawPage);
    if (!/^\d+$/.test(String(rawPage)) || !Number.isSafeInteger(parsedPage) || parsedPage < 1) {
      details.page = 'Page must be a positive integer.';
    } else {
      page = parsedPage;
    }
  }

  let limit = DEFAULT_LIMIT;
  if (rawLimit !== undefined && rawLimit !== '') {
    const parsedLimit = Number(rawLimit);
    if (
      !/^\d+$/.test(String(rawLimit)) ||
      !Number.isSafeInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > MAX_LIMIT
    ) {
      details.limit = `Limit must be an integer between 1 and ${MAX_LIMIT}.`;
    } else {
      limit = parsedLimit;
    }
  }

  let status = null;
  if (rawStatus !== undefined && rawStatus !== '' && rawStatus !== 'All') {
    if (!ORDER_STATUSES.includes(rawStatus)) {
      details.status = `Status filter must be one of: ${ORDER_STATUSES.join(', ')}.`;
    } else {
      status = rawStatus;
    }
  }

  throwIfErrors(details);
  return { page, limit, status };
}

/**
 * Validates and normalizes the body for POST /api/orders.
 * Due date must be today or in the future.
 * @param {Record<string, unknown>} body
 * @param {Date} [now]
 * @returns {{ productName: string, quantity: number, dueDate: string }}
 */
export function validateCreateOrder(body, now = new Date()) {
  const { productName, quantity, dueDate } = body ?? {};
  const details = {};

  const name = typeof productName === 'string' ? productName.trim() : '';
  if (!name) {
    details.productName = 'Product name is required.';
  } else if (name.length > PRODUCT_NAME_MAX_LENGTH) {
    details.productName = `Product name must be at most ${PRODUCT_NAME_MAX_LENGTH} characters.`;
  }

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > QUANTITY_MAX) {
    details.quantity = 'Quantity must be a whole number greater than 0.';
  }

  if (!isValidIsoDate(dueDate)) {
    details.dueDate = 'Due date must be a valid date (YYYY-MM-DD).';
  } else if (dueDate < toLocalIsoDate(now)) {
    details.dueDate = 'Due date cannot be earlier than today.';
  }

  throwIfErrors(details);
  return { productName: name, quantity, dueDate };
}

/**
 * Validates the :id route param.
 * @returns {number}
 */
export function validateOrderId(rawId) {
  const id = Number(rawId);
  if (!/^\d+$/.test(String(rawId)) || !Number.isSafeInteger(id) || id < 1) {
    throw AppError.validation('Invalid request data.', {
      id: 'Order ID must be a positive integer.',
    });
  }
  return id;
}

/**
 * Validates a status-only update payload.
 * @returns {{ status: string }}
 */
export function validateUpdateStatus(body) {
  const { status } = body ?? {};
  if (!ORDER_STATUSES.includes(status)) {
    throw AppError.validation('Invalid request data.', {
      status: `Status must be one of: ${ORDER_STATUSES.join(', ')}.`,
    });
  }
  return { status };
}

/**
 * Validates the body for PATCH /api/orders/:id (status update and/or due-date rescheduling).
 * Rescheduled due dates must not be earlier than the current date.
 * @param {Record<string, unknown>} body
 * @param {Date} [now]
 * @returns {{ status?: string, dueDate?: string }}
 */
export function validateUpdateOrder(body, now = new Date()) {
  const { status, dueDate } = body ?? {};
  if (status === undefined && dueDate === undefined) {
    throw AppError.validation('At least one of status or dueDate must be provided.', {
      body: 'Provide status and/or dueDate to update.',
    });
  }

  const details = {};
  const patch = {};

  if (status !== undefined) {
    if (!ORDER_STATUSES.includes(status)) {
      details.status = `Status must be one of: ${ORDER_STATUSES.join(', ')}.`;
    } else {
      patch.status = status;
    }
  }

  if (dueDate !== undefined) {
    if (!isValidIsoDate(dueDate)) {
      details.dueDate = 'Due date must be a valid date (YYYY-MM-DD).';
    } else if (dueDate < toLocalIsoDate(now)) {
      details.dueDate = 'New due date cannot be earlier than today.';
    } else {
      patch.dueDate = dueDate;
    }
  }

  throwIfErrors(details);
  return patch;
}
