# ERROR HANDLING

All API errors pass through centralized `errorHandler` middleware using `AppError` subclasses (`BadRequestError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`, `ValidationError`, `TooManyRequestsError`).

## Response Format
```json
{
  "success": false,
  "error": "Human-readable message",
  "message": "Human-readable message",
  "code": "ERROR_CODE",
  "errors": []
}
```
Stack traces and internal error details are never exposed in production responses.
