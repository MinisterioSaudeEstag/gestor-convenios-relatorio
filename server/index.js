import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pkg from 'pg';
import bcrypt from 'bcryptjs';
import { GoogleGenAI } from '@google/genai';
import { relatorioTecnicoBody } from './schemas/relatorioTecnico.js';

import { env } from './config/env.js';
import { AppError } from './utils/AppError.js';
import { authenticate, authorize, signToken } from './middlewares/auth.js';
import { validate } from './middlewares/validate.js';
import { apiLimiter, authLimiter, iaLimiter } from './middlewares/rateLimit.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import {
  idParams,
  registerSchema,
  loginSchema,
  criarConvenioBody,
  atualizarConvenioBody,
  criarDocumentoBody,
  listarSugestoesQuery,
  criarSugestaoBody,
  atualizarSugestaoBody,
  analisarBody,
} from './schemas/index.js';
import { ESPECIFICACAO_TECNICO } from './ia/especificacaoTecnico.js';

const { Pool } = pkg;
const app = express();

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 3,
});

let aiClient = null;
const getAI = () => (aiClient ??= new GoogleGenAI({ apiKey: env.GEMINI_API_KEY }));

const CHAVES_DADOS = [
  'numero',
  'processo_sei',
  'entidade',
  'cnpj',
  'municipio',
  'objeto',
  'valor_global',
  'valor_concedente',
  'valor_contrapartida',
  'valor_executado',
  'vigencia_inicio',
  'vigencia_fim',
  'oficio_circular',
  'nota_tecnica',
  'responsavel',
];

let cachedConveniosColumns = null;
async function getConveniosValidColumns() {
  if (cachedConveniosColumns) return cachedConveniosColumns;
  const r = await pool.query(
    `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'convenios'`
  );
  cachedConveniosColumns = new Set(
    r.rows
      .map((x) => x.column_name)
      .filter((c) => !['id', 'criado_em', 'atualizado_em'].includes(c))
  );
  return cachedConveniosColumns;
}

const DUMMY_HASH = bcrypt.hashSync('senha-falsa-para-tempo-constante', 10);
const publicUser = (u) => ({ id: u.id, email: u.email, full_name: u.nome, role: u.role });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

app.set('trust proxy', 1); 
app.use(helmet());
app.use(
  cors((req, cb) => {
    const origin = req.headers.origin;
    let permitido = !origin;

    if (origin) {
      try {
        permitido =
          new URL(origin).host === req.headers.host ||
          env.CORS_ORIGINS.includes(origin) ||
          (!env.isProd && /^http:\/\/localhost:\d+$/.test(origin));
      } catch {
        permitido = false;
      }
    }

    cb(null, {
      origin: permitido,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 600,
    });
  })
);

app.use('/api', apiLimiter);
app.use(express.json({ limit: env.BODY_LIMIT }));

app.get('/api/health', async (req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok' });
});

app.post('/api/auth/register', authLimiter, validate({ body: registerSchema }), async (req, res) => {
  const { email, password, full_name } = req.body;

  if (env.ALLOWED_EMAIL_DOMAINS.length) {
    const dominio = email.split('@')[1];
    if (!env.ALLOWED_EMAIL_DOMAINS.includes(dominio)) {
      throw AppError.forbidden('Cadastro permitido apenas para e-mails institucionais.');
    }
  }

  const existe = await pool.query('SELECT id FROM usuarios WHERE email = $1', [email]);
  if (existe.rows.length) throw AppError.conflict('E-mail já cadastrado no sistema.');

  const senhaHash = await bcrypt.hash(password, 10);

  const { rows } = await pool.query(
    `INSERT INTO usuarios (email, nome, senha_hash, role)
     VALUES ($1, $2, $3, 'employee') RETURNING id, email, nome, role`,
    [email, full_name, senhaHash]
  );

  const user = rows[0];
  res.status(201).json({ success: true, token: signToken(user), user: publicUser(user) });
});

app.post('/api/auth/login', authLimiter, validate({ body: loginSchema }), async (req, res) => {
  const { email, password } = req.body;
  const { rows } = await pool.query('SELECT * FROM usuarios WHERE email = $1', [email]);
  const user = rows[0];

  const ok = await bcrypt.compare(password, user?.senha_hash ?? DUMMY_HASH);
  if (!user || !ok) throw AppError.unauthorized('E-mail ou senha inválidos.');

  res.json({ success: true, token: signToken(user), user: publicUser(user) });
});

app.use('/api', authenticate);

app.get('/api/convenios/:id/relatorio-tecnico', validate({ params: idParams }), async (req, res) => {
  const { rows } = await pool.query(
    'SELECT dados, atualizado_em FROM relatorios_tecnico_fisico WHERE convenio_id = $1',
    [req.params.id]
  );
  res.json(rows[0] ?? { dados: {}, atualizado_em: null });
});
 
app.put(
  '/api/convenios/:id/relatorio-tecnico',
  validate({ params: idParams, body: relatorioTecnicoBody }),
  async (req, res) => {
    const conv = await pool.query('SELECT id FROM convenios WHERE id = $1', [req.params.id]);
    if (!conv.rows.length) throw AppError.notFound('Convênio não encontrado.');
 
    const { rows } = await pool.query(
      `INSERT INTO relatorios_tecnico_fisico (convenio_id, dados, atualizado_por)
       VALUES ($1, $2, $3)
       ON CONFLICT (convenio_id)
       DO UPDATE SET dados = EXCLUDED.dados, atualizado_por = EXCLUDED.atualizado_por,
                     atualizado_em = CURRENT_TIMESTAMP
       RETURNING dados, atualizado_em`,
      [req.params.id, JSON.stringify(req.body.dados), req.user.id]
    );
    res.json(rows[0]);
  }
);

app.get('/api/auth/me', async (req, res) => {
  const { rows } = await pool.query('SELECT id, email, nome, role FROM usuarios WHERE id = $1', [
    req.user.id,
  ]);
  if (!rows.length) throw AppError.unauthorized('Usuário não existe mais.');
  res.json({ user: publicUser(rows[0]) });
});

app.get('/api/gemini-models', authorize('admin'), async (req, res) => {
  const modelos = [];
  for await (const m of await getAI().models.list()) {
    modelos.push({
      name: m.name,
      displayName: m.displayName,
      supportedActions: m.supportedActions,
    });
  }
  res.json(modelos);
});

app.get('/api/convenios', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM convenios ORDER BY criado_em DESC');
  res.json(rows);
});

app.post('/api/convenios', validate({ body: criarConvenioBody }), async (req, res) => {
  const b = req.body;
  const { rows } = await pool.query(
    `INSERT INTO convenios (numero_convenio, objeto, orgao_concedente, convenente, valor_global, valor_repasse, valor_contrapartida)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [
      b.numero_convenio,
      b.objeto,
      b.orgao_concedente,
      b.convenente,
      b.valor_global,
      b.valor_repasse,
      b.valor_contrapartida,
    ]
  );
  res.status(201).json(rows[0]);
});

app.put(
  '/api/convenios/:id',
  validate({ params: idParams, body: atualizarConvenioBody }),
  async (req, res) => {
    const fields = req.body;
    const validas = await getConveniosValidColumns();
    const keys = Object.keys(fields).filter((k) => validas.has(k));
    if (!keys.length) throw AppError.badRequest('Nenhum campo válido fornecido para atualização.');

    const setQuery = keys.map((k, i) => `"${k}" = $${i + 1}`).join(', ');
    const values = keys.map((k) => {
      const v = fields[k];
      return typeof v === 'object' && v !== null ? JSON.stringify(v) : v;
    });
    values.push(req.params.id);

    const { rows } = await pool.query(
      `UPDATE convenios SET ${setQuery}, atualizado_em = CURRENT_TIMESTAMP WHERE id = $${values.length} RETURNING *`,
      values
    );
    if (!rows.length) throw AppError.notFound('Convênio não encontrado.');
    res.json(rows[0]);
  }
);

app.delete('/api/convenios/:id', validate({ params: idParams }), async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM convenios WHERE id = $1', [req.params.id]);
  if (!rowCount) throw AppError.notFound('Convênio não encontrado.');
  res.json({ success: true, message: 'Convênio excluído com sucesso.' });
});

app.get('/api/convenios/:id/documentos', validate({ params: idParams }), async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM documentos WHERE convenio_id = $1', [
    req.params.id,
  ]);
  res.json(rows);
});

app.post('/api/documentos', validate({ body: criarDocumentoBody }), async (req, res) => {
  const { convenio_id, nome, tipo, file_uri, mime, tamanho } = req.body;
  const { rows } = await pool.query(
    `INSERT INTO documentos (convenio_id, nome, tipo, file_uri, mime, tamanho)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [convenio_id, nome, tipo, file_uri, mime, tamanho]
  );
  res.status(201).json(rows[0]);
});

app.delete('/api/documentos/:id', validate({ params: idParams }), async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM documentos WHERE id = $1', [req.params.id]);
  if (!rowCount) throw AppError.notFound('Documento não encontrado.');
  res.json({ success: true, message: 'Documento excluído com sucesso.' });
});

app.get(
  '/api/convenios/:id/sugestoes',
  validate({ params: idParams, query: listarSugestoesQuery }),
  async (req, res) => {
    const { etapa } = req.query;
    let query = 'SELECT * FROM sugestoes_ia WHERE convenio_id = $1 AND status = $2';
    const params = [req.params.id, 'pendente'];
    if (etapa) {
      query += ' AND etapa = $3';
      params.push(etapa);
    }
    query += ' ORDER BY criado_em DESC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  }
);

app.post('/api/sugestoes', validate({ body: criarSugestaoBody }), async (req, res) => {
  const { convenio_id, etapa, dados, status } = req.body;
  const { rows } = await pool.query(
    `INSERT INTO sugestoes_ia (convenio_id, etapa, dados, status) VALUES ($1, $2, $3, $4) RETURNING *`,
    [convenio_id, etapa, JSON.stringify(dados), status || 'pendente']
  );
  res.status(201).json(rows[0]);
});

app.put(
  '/api/sugestoes/:id',
  validate({ params: idParams, body: atualizarSugestaoBody }),
  async (req, res) => {
    const { rows } = await pool.query(
      'UPDATE sugestoes_ia SET status = $1 WHERE id = $2 RETURNING *',
      [req.body.status, req.params.id]
    );
    if (!rows.length) throw AppError.notFound('Sugestão não encontrada.');
    res.json(rows[0]);
  }
);

app.post(
  '/api/convenios/:id/analisar',
  iaLimiter,
  validate({ params: idParams, body: analisarBody }),
  async (req, res) => {
    const { id } = req.params;
    const { etapa, documentosIds, camposEtapa } = req.body;

    const etapaTecnica = etapa.startsWith('tecnico_') ? etapa.slice('tecnico_'.length) : null;
    const espec = etapaTecnica ? ESPECIFICACAO_TECNICO[etapaTecnica] : null;
      if (etapaTecnica && !espec) throw AppError.badRequest('Etapa inválida para o Relatório Técnico Físico.');

    if (!env.GEMINI_API_KEY) {
      throw new AppError('Serviço de IA não configurado no servidor.', 503, {
        code: 'AI_NOT_CONFIGURED',
      });
    }

    const convRes = await pool.query('SELECT * FROM convenios WHERE id = $1', [id]);
    if (!convRes.rows.length) throw AppError.notFound('Convênio não encontrado.');
    const convenio = convRes.rows[0];

    let docsQuery = 'SELECT id, nome, tipo, file_uri, mime FROM documentos WHERE convenio_id = $1';
    const docsParams = [id];
    if (documentosIds.length > 0) {
      docsQuery += ' AND id::text = ANY($2::text[])';
      docsParams.push(documentosIds);
    }
    const docsRes = await pool.query(docsQuery, docsParams);

    const metadadosDocs = docsRes.rows.map(({ id: docId, nome, tipo, mime }) => ({
      id: docId,
      nome,
      tipo,
      mime,
    }));

    const chavesEsperadas = espec
      ? espec.chaves
      : camposEtapa.length > 0 ? camposEtapa : etapa === 'dados' ? CHAVES_DADOS : [];

    const parts = [
      {
        text: `
Você é um analista técnico especializado em convênios e transferências voluntárias do Ministério da Saúde (TransfereGov / SEI).
Sua tarefa é analisar o convênio e os documentos selecionados para sugerir valores precisos para preencher a etapa "${espec ? espec.titulo : etapa}" do Relatório de Acompanhamento ${espec ? 'Técnico Físico' : 'Físico/Financeiro'}.

Dados atuais do convênio no banco:
${JSON.stringify(convenio, null, 2)}

Documentos selecionados:
${JSON.stringify(metadadosDocs, null, 2)}

${chavesEsperadas.length ? `Chaves esperadas dentro de "campos": ${JSON.stringify(chavesEsperadas)}` : ''}
${espec ? espec.instrucoes : ''}

Regras obrigatórias:
1. Retorne APENAS um JSON válido com esta estrutura:
{
  "campos": { "<chave>": "<valor>" },
  "confianca": "alta" | "media" | "baixa",
  "resumo": "resumo curto do que foi encontrado nos documentos",
  "lacunas": ["informação não encontrada ou pendente nos documentos"],
  "equipamentos": []
}
2. Não invente dados numéricos, datas ou valores que não constem nos documentos ou no convênio; omita chaves que não puder inferir com segurança e liste o que faltou em "lacunas".
3. Use datas no formato YYYY-MM-DD (ex.: "2012-12-31") e valores numéricos sem formatação de moeda (ex.: 1100000.00).
4. Se a etapa envolver equipamentos, preencha "equipamentos" como array de objetos quando aplicável.
`,
      },
    ];

    for (const doc of docsRes.rows) {
      if (typeof doc.file_uri === 'string' && doc.file_uri.startsWith('data:')) {
        const match = doc.file_uri.match(/^data:(.*?);base64,(.+)$/);
        if (match) {
          const mimeType = match[1] || doc.mime || 'application/octet-stream';
          const base64Data = match[2];

          if (mimeType === 'application/pdf' || mimeType.startsWith('image/')) {
            parts.push({ inlineData: { mimeType, data: base64Data } });
          } else if (mimeType.startsWith('text/') || mimeType === 'application/json') {
            const textoDecodificado = Buffer.from(base64Data, 'base64').toString('utf-8');
            parts.push({
              text: `\n--- Conteúdo do documento "${doc.nome}" ---\n${textoDecodificado.slice(0, 30000)}\n`,
            });
          }
        }
      }
    }

    const modelo = env.GEMINI_MODEL;
    const maxTentativas = 3;
    let response;

    for (let tentativa = 1; tentativa <= maxTentativas; tentativa++) {
      try {
        response = await getAI().models.generateContent({
          model: modelo,
          contents: parts,
          config: { responseMimeType: 'application/json', temperature: 0.2 },
        });
        break;
      } catch (apiErr) {
        const status = apiErr?.status || apiErr?.code;
        const temporario = status === 503 || status === 429;

        if (!temporario) throw apiErr;

        if (tentativa === maxTentativas) {
          throw new AppError(
            'O modelo do Gemini está com alta demanda. Tente novamente em instantes.',
            503,
            { code: 'AI_BUSY' }
          );
        }

        const esperaMs = tentativa * 2000 + Math.floor(Math.random() * 500);
        console.warn(
          `Gemini retornou ${status} no modelo "${modelo}" (tentativa ${tentativa}/${maxTentativas}). Aguardando ${esperaMs}ms...`
        );
        await sleep(esperaMs);
      }
    }

    let parsed;
    try {
      parsed = JSON.parse(response.text || '{}');
    } catch {
      throw new AppError('A IA retornou uma resposta em formato inválido.', 502, {
        code: 'AI_BAD_RESPONSE',
      });
    }

    const payloadSugestao = {
      campos: parsed.campos && typeof parsed.campos === 'object' ? parsed.campos : {},
      confianca: ['alta', 'media', 'baixa'].includes(parsed.confianca) ? parsed.confianca : 'media',
      resumo: typeof parsed.resumo === 'string' ? parsed.resumo : '',
      lacunas: Array.isArray(parsed.lacunas) ? parsed.lacunas : [],
      equipamentos: Array.isArray(parsed.equipamentos) ? parsed.equipamentos : [],
    };

    const { rows } = await pool.query(
      `INSERT INTO sugestoes_ia (convenio_id, etapa, dados, status)
       VALUES ($1, $2, $3, 'pendente') RETURNING *`,
      [id, etapa, JSON.stringify(payloadSugestao)]
    );

    res.status(201).json(rows[0]);
  }
);

app.use(notFoundHandler);
app.use(errorHandler);

if (process.env.VERCEL !== '1') {
  app.listen(env.PORT, () => console.log(`🚀 API rodando na porta ${env.PORT}`));
}

export default app;