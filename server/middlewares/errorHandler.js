import { AppError } from '../utils/AppError.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, res, next) {
  next(AppError.notFound(`Rota ${req.method} ${req.originalUrl} não encontrada.`));
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = 500;
  let message = 'Erro interno do servidor.';
  let code = 'INTERNAL_ERROR';
  let details;

  if (err instanceof AppError) {
    status = err.statusCode;
    message = err.message;
    code = err.code ?? code;
    details = err.details;
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Corpo da requisição muito grande.';
    code = 'PAYLOAD_TOO_LARGE';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'JSON inválido no corpo da requisição.';
    code = 'INVALID_JSON';
  } else if (err.code === '23505') {
    status = 409;
    message = 'Já existe um registro com esses dados.';
    code = 'DUPLICATE';
  } else if (err.code === '23503') {
    status = 409;
    message = 'Operação não permitida: o registro está vinculado a outros dados.';
    code = 'FOREIGN_KEY';
  } else if (err.code === '23502' || err.code === '22P02') {
    status = 400;
    message = 'Dados ausentes ou em formato inválido.';
    code = 'INVALID_DATA';
  }

  if (status >= 500) console.error(`[${req.method} ${req.originalUrl}]`, err);

  const body = { error: message, code };
  if (details) body.details = details;
  if (!env.isProd && status >= 500) body.debug = err.message;

  res.status(status).json(body);
}