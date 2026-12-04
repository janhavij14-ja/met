export interface FieldError {
  field: string;
  message: string;
}

export class AppError extends Error {
  status: number;
  code: string;
  errors?: FieldError[];
  extra?: Record<string, unknown>;

  constructor(
    message: string,
    status = 500,
    code = 'INTERNAL_ERROR',
    errors?: FieldError[],
    extra?: Record<string, unknown>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors;
    this.extra = extra;
  }
}

export class BadRequestError extends AppError {
  constructor(message: string, code = 'BAD_REQUEST', errors?: FieldError[]) {
    super(message, 400, code, errors);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required. Please sign in to continue.', code = 'UNAUTHORIZED') {
    super(message, 401, code);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Access denied.', code = 'FORBIDDEN') {
    super(message, 403, code);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found.', code = 'NOT_FOUND', extra?: Record<string, unknown>) {
    super(message, 404, code, undefined, extra);
  }
}

export class ConflictError extends AppError {
  constructor(message: string, code = 'CONFLICT', extra?: Record<string, unknown>) {
    super(message, 409, code, undefined, extra);
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validation failed', errors: FieldError[] = []) {
    super(message, 422, 'VALIDATION_ERROR', errors);
  }
}

export class TooManyRequestsError extends AppError {
  constructor(message = 'Too many requests. Please try again later.') {
    super(message, 429, 'RATE_LIMITED');
  }
}
