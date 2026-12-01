import rateLimit from 'express-rate-limit';
import { AppError } from '../utils/AppError.js';

const criar = (opcoes, mensagem) =>
  rateLimit({
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res, next) =>
      next(new AppError(mensagem, 429, { code: 'RATE_LIMIT' })),
    ...opcoes,
  });

export const apiLimiter = criar(
  { windowMs: 15 * 60 * 1000, limit: 300 },
  'Muitas requisições. Tente novamente em alguns minutos.'
);

export const authLimiter = criar(
  { windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true },
  'Muitas tentativas de acesso. Aguarde 15 minutos.'
);

export const iaLimiter = criar(
  { windowMs: 10 * 60 * 1000, limit: 15 },
  'Limite de análises com IA atingido. Aguarde alguns minutos.'
);