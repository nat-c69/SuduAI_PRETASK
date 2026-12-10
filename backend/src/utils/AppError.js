/**
 * Operational error with an HTTP status and a stable machine-readable code.
 * Thrown by validators/services and rendered by the error handler middleware.
 */
export class AppError extends Error {
  /**
   * @param {number} status HTTP status code
   * @param {string} code Machine-readable error code
   * @param {string} message Human-readable message
   * @param {Record<string, string>} [details] Optional field-level details
   */
  constructor(status, code, message, details) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static validation(message, details) {
    return new AppError(400, 'VALIDATION_ERROR', message, details);
  }

  static unauthorized(message = 'Authentication required.') {
    return new AppError(401, 'UNAUTHORIZED', message);
  }

  static notFound(message) {
    return new AppError(404, 'NOT_FOUND', message);
  }

  static conflict(message, details) {
    return new AppError(409, 'CONFLICT', message, details);
  }
}
