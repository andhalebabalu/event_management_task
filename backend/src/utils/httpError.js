export class HttpError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export const notFound = (what) => new HttpError(404, 'NOT_FOUND', `${what} not found.`);

export const invalid = (errors) =>
  new HttpError(422, 'VALIDATION_ERROR', 'Some fields need attention.', { errors });
