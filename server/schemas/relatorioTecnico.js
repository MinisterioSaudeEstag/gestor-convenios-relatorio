import { z } from 'zod';

const num = z.number().finite().min(0);

const equipamento = z.object({
  objeto: z.string().trim().min(1).max(300),
  autorizado: num,
  adquirido: num,
  unitario: num,
  total: num.nullable().default(null),
  pago: num.nullable().default(null),
  patrimonio: z.string().max(1000).default(''),
  localizacao: z.string().max(1000).default(''),
  situacao: z.enum(['conforme', 'nao_conforme']).nullable().default(null),
  observacao: z.string().max(3000).default(''),
});

export const relatorioTecnicoBody = z.object({
  dados: z.object({
    planilha: z
      .object({ arquivo: z.string().max(255), importadoEm: z.string().max(40) })
      .nullable()
      .default(null),
    equipamentos: z.array(equipamento).max(500).default([]),
    respostas: z.record(z.string().max(40), z.unknown()).default({}),
    concluidas: z.array(z.number().int().min(0).max(6)).max(7).default([]),
  }),
});
