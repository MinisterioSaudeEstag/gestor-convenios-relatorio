import { AppError } from '../utils/AppError.js';

export const validate = (schemas) => (req, res, next) => {
  const erros = [];

  for (const parte of ['params', 'query', 'body']) {
    if (!schemas[parte]) continue;

    const entrada = parte === 'body' ? (req.body ?? {}) : req[parte];
    const r = schemas[parte].safeParse(entrada);

    if (!r.success) {
      erros.push(
        ...r.error.issues.map((i) => ({
          campo: [parte, ...i.path].join('.'),
          mensagem: i.message,
        }))
      );
    } else if (parte === 'query') {
      Object.defineProperty(req, 'query', {
        value: r.data,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    } else {
      req[parte] = r.data;
    }
  }

  if (erros.length) {
    throw AppError.badRequest('Dados inválidos.', { code: 'VALIDATION_ERROR', details: erros });
  }
  next();
};