import { z } from 'zod';

const id = z
  .union([z.string(), z.number()])
  .transform((v) => String(v).trim())
  .pipe(z.string().regex(/^[\w-]{1,64}$/, 'ID inválido.'));

const texto = (max) => z.string().trim().min(1, 'Obrigatório.').max(max);
const dinheiro = z.coerce.number().min(0, 'Valor não pode ser negativo.');

export const idParams = z.object({ id });

// Auth
const email = z.string().trim().toLowerCase().email('E-mail inválido.').max(255);

export const registerSchema = z.object({
  full_name: texto(120).refine((v) => v.length >= 2, 'Nome muito curto.'),
  email,
  password: z
    .string()
    .min(8, 'A senha deve ter ao menos 8 caracteres.')
    .max(72, 'A senha deve ter no máximo 72 caracteres.'), 
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Informe a senha.').max(72),
});

export const criarConvenioBody = z.object({
  numero_convenio: texto(100),
  objeto: texto(5000),
  orgao_concedente: texto(255),
  convenente: texto(255),
  valor_global: dinheiro,
  valor_repasse: dinheiro,
  valor_contrapartida: dinheiro.default(0),
});

export const atualizarConvenioBody = z
  .record(z.string(), z.unknown())
  .refine((o) => Object.keys(o).length > 0, 'Informe ao menos um campo.');

export const criarDocumentoBody = z.object({
  convenio_id: id,
  nome: texto(255),
  tipo: z.string().trim().max(100).optional(),
  file_uri: z.string().startsWith('data:', 'file_uri deve ser um data URI.'),
  mime: z.string().max(150).optional(),
  tamanho: z.coerce.number().int().min(0).optional(),
});

export const listarSugestoesQuery = z.object({
  etapa: z.string().trim().max(50).optional(),
});

export const criarSugestaoBody = z.object({
  convenio_id: id,
  etapa: texto(50),
  dados: z.record(z.string(), z.unknown()),
  status: z.string().trim().max(30).optional(),
});

export const atualizarSugestaoBody = z.object({ status: texto(30) });

export const analisarBody = z.object({
  etapa: texto(50),
  documentosIds: z.array(id).max(50).default([]),
  camposEtapa: z.array(z.string().max(80)).max(100).default([]),
});