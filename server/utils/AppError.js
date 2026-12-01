export class AppError extends Error {
  constructor(message, statusCode = 500, { code, details } = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace?.(this, this.constructor);
  }

  static badRequest(msg = 'Requisição inválida.', o = {}) {
    return new AppError(msg, 400, { code: 'BAD_REQUEST', ...o });
  }
  static unauthorized(msg = 'Não autenticado.', o = {}) {
    return new AppError(msg, 401, { code: 'UNAUTHORIZED', ...o });
  }
  static forbidden(msg = 'Acesso negado.', o = {}) {
    return new AppError(msg, 403, { code: 'FORBIDDEN', ...o });
  }
  static notFound(msg = 'Recurso não encontrado.', o = {}) {
    return new AppError(msg, 404, { code: 'NOT_FOUND', ...o });
  }
  static conflict(msg = 'Conflito.', o = {}) {
    return new AppError(msg, 409, { code: 'CONFLICT', ...o });
  }
}