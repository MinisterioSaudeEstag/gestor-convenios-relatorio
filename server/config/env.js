import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const lista = z
  .string()
  .default('')
  .transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean));

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z.string().min(1, 'obrigatória'),
  JWT_SECRET: z.string().min(32, 'precisa ter ao menos 32 caracteres'),
  JWT_EXPIRES_IN: z.string().default('8h'),
  CORS_ORIGINS: lista, 
  ALLOWED_EMAIL_DOMAINS: lista, 
  BODY_LIMIT: z.string().default('4mb'),
  GEMINI_API_KEY: z.string().optional(), 
  GEMINI_MODEL: z.string().default('gemini-3.8-flash'), GEMINI_FALLBACK_MODEL: z.string().optional(),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const problemas = parsed.error.issues
    .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
    .join('\n');
  console.error(`❌ Variáveis de ambiente inválidas:\n${problemas}`);
  throw new Error('Variáveis de ambiente inválidas. Veja o log acima.');
}

export const env = {
  ...parsed.data,
  isProd: parsed.data.NODE_ENV === 'production',
};