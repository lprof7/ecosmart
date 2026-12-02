export class AppError extends Error {
  public readonly code: string;
  public readonly httpStatus: number;
  public readonly details?: unknown;

  constructor(code: string, httpStatus: number, messageKey: string, details?: unknown) {
    super(messageKey);
    this.name = "AppError";
    this.code = code;
    this.httpStatus = httpStatus;
    this.details = details;
  }
}

export const Errors = {
  unauthorized: (msg = "errors.unauthorized") => new AppError("UNAUTHORIZED", 401, msg),
  forbidden: (msg = "errors.forbidden") => new AppError("FORBIDDEN", 403, msg),
  subscriptionInactive: () =>
    new AppError("SUBSCRIPTION_INACTIVE", 403, "errors.subscription_inactive"),
  notFound: (msg = "errors.not_found") => new AppError("NOT_FOUND", 404, msg),
  badRequest: (msg = "errors.bad_request", details?: unknown) =>
    new AppError("BAD_REQUEST", 400, msg, details),
  conflict: (msg = "errors.conflict") => new AppError("CONFLICT", 409, msg)
};
