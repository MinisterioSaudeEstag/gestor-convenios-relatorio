import * as XLSX from 'xlsx';

export const TAMANHO_MAX_BYTES = 5 * 1024 * 1024;
export const EXTENSOES = ['xlsx', 'xls', 'csv'];

const SINONIMOS = {
  objeto: ['objeto', 'item', 'equipamento', 'descricao', 'material'],
  autorizado: ['pad autorizado', 'autorizado', 'quantidade autorizada', 'qtd autorizada', 'quantidade aprovada', 'qtd pad'],
  adquirido: ['adquirido', 'quantidade adquirida', 'qtd adquirida', 'qtd adquirido'],
  unitario: ['valor unitario', 'vl unitario', 'valor unit', 'preco unitario'],
  total: ['valor total', 'vl total', 'total'],
  pago: ['valor pago', 'vl pago', 'pago'],
};
const ORDEM = ['objeto', 'autorizado', 'adquirido', 'unitario', 'total', 'pago'];
const OBRIGATORIAS = ['objeto', 'autorizado', 'adquirido', 'unitario'];
const ROTULOS = {
  objeto: 'Objeto',
  autorizado: 'PAD Autorizado',
  adquirido: 'Adquirido',
  unitario: 'Valor Unitário',
  total: 'Valor Total',
  pago: 'Valor Pago',
};

const norm = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const brl = (n) =>
  n == null ? '—' : Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const pct = (n) =>
  n == null ? '—' : `${Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

export function paraNumero(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  let s = String(v).replace(/R\$|\s/g, '');
  if (!s || s === '-') return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

const arredonda = (n) => Math.round(n * 100) / 100;

function mapearCabecalho(linha) {
  const cels = linha.map(norm);
  const usadas = new Set();
  const mapa = {};
  for (const campo of ORDEM) {
    const syn = SINONIMOS[campo];
    let idx = cels.findIndex((c, i) => !usadas.has(i) && c && syn.includes(c));
    if (idx < 0) idx = cels.findIndex((c, i) => !usadas.has(i) && c && syn.some((s) => c.includes(s)));
    if (idx >= 0) {
      mapa[campo] = idx;
      usadas.add(idx);
    }
  }
  return mapa;
}

function localizarCabecalho(linhas) {
  let melhor = null;
  for (let i = 0; i < Math.min(linhas.length, 30); i++) {
    const mapa = mapearCabecalho(linhas[i] || []);
    const n = Object.keys(mapa).length;
    if (mapa.objeto !== undefined && n >= 3 && (!melhor || n > melhor.n)) melhor = { i, mapa, n };
  }
  return melhor;
}

export function processarLinhas(linhas, { arquivo = '', aba = '' } = {}) {
  const alertas = [];
  const cab = localizarCabecalho(linhas);

  if (!cab) {
    return {
      ok: false,
      itens: [],
      resumo: null,
      alertas: [
        {
          nivel: 'erro',
          mensagem:
            'Não encontrei o cabeçalho da planilha. Use as colunas: Objeto, PAD Autorizado, Adquirido, Valor Unitário, Valor Total e Valor Pago.',
        },
      ],
      meta: { arquivo, aba },
    };
  }

  const { mapa } = cab;
  const faltando = OBRIGATORIAS.filter((c) => mapa[c] === undefined);
  if (faltando.length) {
    alertas.push({
      nivel: 'erro',
      mensagem: `Colunas obrigatórias não encontradas: ${faltando.map((c) => ROTULOS[c]).join(', ')}.`,
    });
    return { ok: false, itens: [], resumo: null, alertas, meta: { arquivo, aba } };
  }

  const itens = [];
  let totalDeclarado = null;
  const vistos = new Map();

  for (let i = cab.i + 1; i < linhas.length; i++) {
    const l = linhas[i] || [];
    const objeto = String(l[mapa.objeto] ?? '').replace(/\s+/g, ' ').trim();
    const vazia = !objeto && ORDEM.every((c) => mapa[c] === undefined || l[mapa[c]] == null || l[mapa[c]] === '');
    if (vazia) continue;

    const get = (c) => (mapa[c] === undefined ? null : paraNumero(l[mapa[c]]));
    const nLinha = i + 1;

    if (norm(objeto).startsWith('total')) {
      totalDeclarado = {
        autorizado: get('autorizado'),
        adquirido: get('adquirido'),
        unitario: get('unitario'),
        total: get('total'),
        pago: get('pago'),
      };
      continue;
    }
    if (!objeto) {
      alertas.push({ nivel: 'aviso', mensagem: `Linha ${nLinha}: item sem nome (Objeto) foi ignorado.` });
      continue;
    }

    const item = {
      objeto: objeto.replace(/^[-–•]\s*/, ''),
      autorizado: get('autorizado'),
      adquirido: get('adquirido'),
      unitario: get('unitario'),
      total: get('total'),
      pago: get('pago'),
      patrimonio: '',
      localizacao: '',
      situacao: null,
      observacao: '',
    };

    if (item.autorizado == null || item.adquirido == null || item.unitario == null) {
      alertas.push({
        nivel: 'erro',
        mensagem: `Linha ${nLinha} (${item.objeto}): quantidade ou valor unitário ausente/ilegível.`,
      });
      continue;
    }
    if (item.adquirido > item.autorizado) {
      alertas.push({
        nivel: 'erro',
        mensagem: `Linha ${nLinha} (${item.objeto}): adquirido (${item.adquirido}) maior que o autorizado (${item.autorizado}).`,
      });
    }
    const esperado = arredonda(item.autorizado * item.unitario);
    if (item.total != null && Math.abs(item.total - esperado) > 0.01) {
      alertas.push({
        nivel: 'aviso',
        mensagem: `Linha ${nLinha} (${item.objeto}): Valor Total ${brl(item.total)} difere de autorizado × unitário (${brl(esperado)}).`,
      });
    }
    if (item.total == null) item.total = esperado;

    const chave = norm(item.objeto);
    if (vistos.has(chave)) {
      alertas.push({ nivel: 'aviso', mensagem: `Linha ${nLinha}: "${item.objeto}" aparece repetido (também na linha ${vistos.get(chave)}).` });
    } else vistos.set(chave, nLinha);

    itens.push(item);
  }

  if (!itens.length) {
    alertas.push({ nivel: 'erro', mensagem: 'Nenhum item válido foi encontrado abaixo do cabeçalho.' });
    return { ok: false, itens, resumo: null, alertas, meta: { arquivo, aba } };
  }

  const soma = (fn) => arredonda(itens.reduce((a, it) => a + (fn(it) || 0), 0));
  const resumo = {
    qtdItens: itens.length,
    itensNaoAdquiridos: itens.filter((i) => i.adquirido === 0).length,
    autorizado: soma((i) => i.autorizado),
    adquirido: soma((i) => i.adquirido),
    valorTotal: soma((i) => i.total),
    valorAdquirido: soma((i) => i.adquirido * i.unitario),
    valorPago: soma((i) => i.pago),
  };
  resumo.pctFisicoQtd = resumo.autorizado ? arredonda((resumo.adquirido / resumo.autorizado) * 100) : null;
  resumo.pctFisicoValor = resumo.valorTotal ? arredonda((resumo.valorAdquirido / resumo.valorTotal) * 100) : null;

  if (totalDeclarado) {
    const conf = [
      ['autorizado', 'PAD Autorizado', resumo.autorizado],
      ['adquirido', 'Adquirido', resumo.adquirido],
      ['total', 'Valor Total', resumo.valorTotal],
    ];
    for (const [c, rot, calc] of conf) {
      const d = totalDeclarado[c];
      if (d != null && Math.abs(d - calc) > 0.01) {
        alertas.push({
          nivel: 'aviso',
          mensagem: `Linha TOTAL: ${rot} informado (${c === 'total' ? brl(d) : d}) difere da soma dos itens (${c === 'total' ? brl(calc) : calc}).`,
        });
      }
    }
  }

  return { ok: !alertas.some((a) => a.nivel === 'erro'), itens, resumo, alertas, meta: { arquivo, aba } };
}

export async function lerPlanilhaEquipamentos(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (!EXTENSOES.includes(ext)) throw new Error('Formato não suportado. Envie um arquivo .xlsx, .xls ou .csv.');
  if (file.size > TAMANHO_MAX_BYTES) throw new Error('Arquivo maior que 5 MB.');

  const buf = await file.arrayBuffer();
  let wb;
  try {
    wb = XLSX.read(buf, { type: 'array' });
  } catch {
    throw new Error('Não foi possível abrir o arquivo. Verifique se ele não está corrompido ou protegido por senha.');
  }

  let ultimo = null;
  for (const aba of wb.SheetNames) {
    const linhas = XLSX.utils.sheet_to_json(wb.Sheets[aba], { header: 1, raw: true, defval: null, blankrows: false });
    const r = processarLinhas(linhas, { arquivo: file.name, aba });
    if (r.ok || r.itens.length) return r;
    ultimo = r;
  }
  return ultimo ?? processarLinhas([], { arquivo: file.name });
}

export function baixarModeloPlanilha() {
  const dados = [
    ['Objeto', 'PAD Autorizado', 'Adquirido', 'Valor Unitário', 'Valor Total', 'Valor Pago'],
    ['Computador (Desktop-Básico)', 4, 4, 4500, 18000, ''],
    ['Mesa de Escritório', 6, 0, 300, 1800, ''],
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(dados), 'Equipamentos');
  XLSX.writeFile(wb, 'modelo_planilha_equipamentos.xlsx');
}

const r2 = (n) => Math.round(n * 100) / 100;
const chaveNome = (s) => String(s || '').trim().toLowerCase();

export function paraItensDoSistema(itens = []) {
  return itens.map((i) => {
    const adq = i.adquirido ?? 0;
    const unitPago = adq > 0 ? (i.pago ? r2(i.pago / adq) : i.unitario) : null;
    return {
      item: i.objeto,
      quantidade_aprovada: i.autorizado,
      valor_unitario_aprovado: i.unitario,
      quantidade_adquirida: adq,
      valor_unitario_adquirido: unitPago,
      fornecedor: '',
      nota_fiscal: '',
      data_nf: '',
    };
  });
}

export function mesclarPlanilha(existentes = [], novos = []) {
  const mapa = new Map(existentes.map((e) => [chaveNome(e.item), e]));
  return novos.map((n) => {
    const e = mapa.get(chaveNome(n.item));
    return e ? { ...n, fornecedor: e.fornecedor || '', nota_fiscal: e.nota_fiscal || '', data_nf: e.data_nf || '' } : n;
  });
}