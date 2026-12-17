import * as XLSX from 'xlsx';

export const TAMANHO_MAX_BYTES = 5 * 1024 * 1024;
export const EXTENSOES = ['xlsx', 'xls', 'csv'];

const INVISIVEIS = /[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g;

const norm = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const limpa = (v) => String(v ?? '').replace(INVISIVEIS, '').replace(/\s+/g, ' ').trim();
const arredonda = (n) => Math.round(n * 100) / 100;
const positivo = (n) => (n != null && n > 0 ? n : null);
const unicos = (arr) => [...new Set(arr.filter(Boolean))];

export const brl = (n) =>
  n == null ? '—' : Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const pct = (n) =>
  n == null ? '—' : `${Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

export function paraNumero(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  let s = String(v).replace(INVISIVEIS, '').replace(/R\$|\s|\u00a0/g, '');
  if (!s || s === '-') return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function montarResumo(itens) {
  const soma = (fn) => arredonda(itens.reduce((a, it) => a + (fn(it) || 0), 0));
  const resumo = {
    qtdItens: itens.length,
    itensNaoAdquiridos: itens.filter((i) => i.adquirido === 0).length,
    autorizado: soma((i) => i.autorizado),
    adquirido: soma((i) => i.adquirido),
    valorTotal: soma((i) => i.total),
    valorAdquirido: soma((i) => i.adquirido * (i.unitario || 0)),
    valorPago: soma((i) => i.pago),
  };
  resumo.pctFisicoQtd = resumo.autorizado ? arredonda((resumo.adquirido / resumo.autorizado) * 100) : null;
  resumo.pctFisicoValor = resumo.valorTotal ? arredonda((resumo.valorAdquirido / resumo.valorTotal) * 100) : null;
  return resumo;
}

const ANEXO = {
  descricao: ['descricao'],
  pad: ['valor unitario no pad'],
  aceite: ['valor aceite licitatorio', 'aceite licitatorio'],
  nfValor: ['valor unitario na nota fiscal'],
  nf: ['nota fiscal'],
  patrimonio: ['numero de patrimonio', 'patrimonio'],
  marca: ['marca modelo'],
  serie: ['n de serie', 'numero de serie'],
  local: ['localizacao na unidade de saude', 'localizacao'],
  obs: ['observacao sems', 'observacao'],
};
const ANEXO_ORDEM = ['descricao', 'pad', 'aceite', 'nfValor', 'nf', 'patrimonio', 'marca', 'serie', 'local', 'obs'];

function mapearAnexo(linha) {
  const cels = linha.map(norm);
  const usadas = new Set();
  const mapa = {};
  for (const campo of ANEXO_ORDEM) {
    const syn = ANEXO[campo];
    let idx = cels.findIndex((c, i) => !usadas.has(i) && c && syn.includes(c));
    if (idx < 0 && campo !== 'nf') idx = cels.findIndex((c, i) => !usadas.has(i) && c && syn.some((s) => c.includes(s)));
    if (idx >= 0) {
      mapa[campo] = idx;
      usadas.add(idx);
    }
  }
  return mapa;
}

function localizarAnexo(linhas) {
  for (let i = 0; i < Math.min(linhas.length, 40); i++) {
    const mapa = mapearAnexo(linhas[i] || []);
    if (mapa.descricao !== undefined && mapa.pad !== undefined && mapa.nfValor !== undefined) return { i, mapa };
  }
  return null;
}

export function lerCabecalhoAnexo(linhas, ate) {
  const texto = linhas
    .slice(0, ate)
    .map((l) => (l || []).map(limpa).filter(Boolean).join(' '))
    .join('\n');
  const cab = {};

  const nome = texto.match(/convenente\s*:\s*(.+?)\s*(?:[-–—]\s*cnpj\b|\n|$)/i);
  if (nome && !/^[x\s]*$/i.test(nome[1])) cab.entidade = nome[1].trim();

  const cnpj = texto.match(/cnpj\s*:?\s*(\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2})/i);
  if (cnpj) cab.cnpj = cnpj[1];

  const numero = texto.match(/n[º°o]\s*conv[eê]nio\s*:\s*(\d+)\s*\/\s*(\d{2,4})/i);
  if (numero) cab.numero = `${numero[1]}/${numero[2]}`;

  const vig = texto.match(/vig[eê]ncia\s*:\s*(\d{2})\/(\d{2})\/(\d{4})/i);
  if (vig) cab.vigencia_fim = `${vig[3]}-${vig[2]}-${vig[1]}`;

  const valor = texto.match(/valor global\s*:\s*(?:R\$\s*)?(\d[\d.]*,\d{2})/i);
  if (valor) cab.valor_global = paraNumero(valor[1]);

  const resp = texto.match(/nome\s*:\s*(.*?)\s*telefone/i);
  if (resp && !/^[x\s]*$/i.test(resp[1])) cab.responsavel = resp[1].trim();

  return cab;
}

function processarAnexo(linhas, { i: cabIdx, mapa }, { arquivo, aba }) {
  const alertas = [];

  const prox = (linhas[cabIdx + 1] || []).map(norm);
  const colNumero = prox.findIndex((c) => c === 'numero');
  const colEmpresa = prox.findIndex((c) => c === 'empresa');
  let inicio = cabIdx + 1;
  if (colNumero >= 0 || colEmpresa >= 0) {
    if (colNumero >= 0) mapa.nf = colNumero;
    if (colEmpresa >= 0) mapa.empresa = colEmpresa;
    inicio = cabIdx + 2;
  }

  const grupos = new Map();
  for (let r = inicio; r < linhas.length; r++) {
    const l = linhas[r] || [];
    const get = (c) => (mapa[c] === undefined ? null : l[mapa[c]]);
    const u = {
      descricao: limpa(get('descricao')),
      pad: positivo(paraNumero(get('pad'))),
      aceite: positivo(paraNumero(get('aceite'))),
      nfValor: positivo(paraNumero(get('nfValor'))),
      nf: limpa(get('nf')),
      empresa: limpa(get('empresa')),
      patrimonio: limpa(get('patrimonio')),
      marca: limpa(get('marca')),
      serie: limpa(get('serie')),
      local: limpa(get('local')),
      obs: limpa(get('obs')),
    };
    if (!u.descricao) {
      if (u.pad || u.nfValor || u.nf || u.patrimonio) {
        alertas.push({ nivel: 'aviso', mensagem: `Linha ${r + 1}: há dados sem Descrição; a linha foi ignorada.` });
      }
      continue;
    }
    u.adquirida = u.nfValor != null || u.nf !== '';
    const chave = norm(u.descricao);
    if (!grupos.has(chave)) grupos.set(chave, { nome: u.descricao.replace(/^[-–•]\s*/, ''), unidades: [] });
    grupos.get(chave).unidades.push(u);
  }

  const itens = [];
  for (const { nome, unidades } of grupos.values()) {
    const pads = unicos(unidades.map((u) => u.pad));
    const adquiridas = unidades.filter((u) => u.adquirida);
    const comPreco = adquiridas.filter((u) => u.nfValor != null);
    const pago = arredonda(comPreco.reduce((a, u) => a + u.nfValor, 0));
    const aceite = unicos(unidades.map((u) => u.aceite))[0] ?? null;

    if (!pads.length) alertas.push({ nivel: 'erro', mensagem: `"${nome}": informe o Valor Unitário no PAD.` });
    if (pads.length > 1)
      alertas.push({ nivel: 'aviso', mensagem: `"${nome}": valores unitários diferentes no PAD (${pads.map(brl).join(', ')}); foi usado ${brl(pads[0])}.` });
    if (adquiridas.length > comPreco.length)
      alertas.push({ nivel: 'aviso', mensagem: `"${nome}": ${adquiridas.length - comPreco.length} unidade(s) com nota fiscal sem Valor Unitário na Nota Fiscal.` });
    if (aceite != null && pads[0] != null && aceite > pads[0])
      alertas.push({ nivel: 'aviso', mensagem: `"${nome}": valor de aceite licitatório (${brl(aceite)}) acima do valor no PAD (${brl(pads[0])}).` });

    const unitario = pads[0] ?? null;
    itens.push({
      objeto: nome,
      autorizado: unidades.length,
      adquirido: adquiridas.length,
      unitario,
      total: arredonda(unidades.length * (unitario || 0)),
      pago: pago > 0 ? pago : null,
      aceite,
      fornecedor: unicos(adquiridas.map((u) => u.empresa)).join('; '),
      nota_fiscal: unicos(adquiridas.map((u) => u.nf)).join('; '),
      patrimonio: unicos(unidades.map((u) => u.patrimonio)).join(', '),
      localizacao: unicos(unidades.map((u) => u.local)).join('; '),
      marca_modelo: unicos(unidades.map((u) => u.marca)).join('; '),
      serie: unicos(unidades.map((u) => u.serie)).join('; '),
      observacao: unicos(unidades.map((u) => u.obs)).join('; '),
      situacao: null,
    });
  }

  const cabecalho = lerCabecalhoAnexo(linhas, cabIdx);
  const meta = { arquivo, aba, formato: 'anexo' };

  if (!itens.length) {
    alertas.push({ nivel: 'erro', mensagem: 'Nenhum item preenchido. Preencha a coluna Descrição e os valores (uma unidade por linha).' });
    return { ok: false, itens, resumo: null, alertas, cabecalho, meta };
  }

  alertas.unshift({
    nivel: 'info',
    mensagem:
      'Formato Anexo I reconhecido: cada linha é uma unidade. Unidades sem valor ou número de nota fiscal são tratadas como não adquiridas.',
  });
  return { ok: !alertas.some((a) => a.nivel === 'erro'), itens, resumo: montarResumo(itens), alertas, cabecalho, meta };
}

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

function processarSimples(linhas, { arquivo, aba }) {
  const alertas = [];
  const meta = { arquivo, aba, formato: 'simples' };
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
            'Não encontrei o cabeçalho da planilha. Use o modelo para download (Anexo I) ou as colunas: Objeto, PAD Autorizado, Adquirido, Valor Unitário, Valor Total e Valor Pago.',
        },
      ],
      cabecalho: {},
      meta,
    };
  }

  const { mapa } = cab;
  const faltando = OBRIGATORIAS.filter((c) => mapa[c] === undefined);
  if (faltando.length) {
    alertas.push({ nivel: 'erro', mensagem: `Colunas obrigatórias não encontradas: ${faltando.map((c) => ROTULOS[c]).join(', ')}.` });
    return { ok: false, itens: [], resumo: null, alertas, cabecalho: {}, meta };
  }

  const itens = [];
  let totalDeclarado = null;
  const vistos = new Map();

  for (let i = cab.i + 1; i < linhas.length; i++) {
    const l = linhas[i] || [];
    const objeto = limpa(l[mapa.objeto]);
    const vazia = !objeto && ORDEM.every((c) => mapa[c] === undefined || l[mapa[c]] == null || l[mapa[c]] === '');
    if (vazia) continue;

    const get = (c) => (mapa[c] === undefined ? null : paraNumero(l[mapa[c]]));
    const nLinha = i + 1;

    if (norm(objeto).startsWith('total')) {
      totalDeclarado = { autorizado: get('autorizado'), adquirido: get('adquirido'), unitario: get('unitario'), total: get('total'), pago: get('pago') };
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
      alertas.push({ nivel: 'erro', mensagem: `Linha ${nLinha} (${item.objeto}): quantidade ou valor unitário ausente/ilegível.` });
      continue;
    }
    if (item.adquirido > item.autorizado) {
      alertas.push({ nivel: 'erro', mensagem: `Linha ${nLinha} (${item.objeto}): adquirido (${item.adquirido}) maior que o autorizado (${item.autorizado}).` });
    }
    const esperado = arredonda(item.autorizado * item.unitario);
    if (item.total != null && Math.abs(item.total - esperado) > 0.01) {
      alertas.push({ nivel: 'aviso', mensagem: `Linha ${nLinha} (${item.objeto}): Valor Total ${brl(item.total)} difere de autorizado × unitário (${brl(esperado)}).` });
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
    return { ok: false, itens, resumo: null, alertas, cabecalho: {}, meta };
  }

  const resumo = montarResumo(itens);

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

  return { ok: !alertas.some((a) => a.nivel === 'erro'), itens, resumo, alertas, cabecalho: {}, meta };
}

export function processarLinhas(linhas, { arquivo = '', aba = '' } = {}) {
  const anexo = localizarAnexo(linhas);
  if (anexo) return processarAnexo(linhas, anexo, { arquivo, aba });
  return processarSimples(linhas, { arquivo, aba });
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
    const linhas = XLSX.utils.sheet_to_json(wb.Sheets[aba], { header: 1, raw: true, defval: null, blankrows: true });
    const r = processarLinhas(linhas, { arquivo: file.name, aba });
    if (r.ok || r.itens.length) return r;
    ultimo = r;
  }
  return ultimo ?? processarLinhas([], { arquivo: file.name });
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
      fornecedor: i.fornecedor || '',
      nota_fiscal: i.nota_fiscal || '',
      data_nf: '',
      ...(i.aceite != null ? { valor_aceite: i.aceite } : {}),
      ...(i.marca_modelo ? { marca_modelo: i.marca_modelo } : {}),
      ...(i.serie ? { serie: i.serie } : {}),
    };
  });
}

export function mesclarPlanilha(existentes = [], novos = []) {
  const mapa = new Map(existentes.map((e) => [chaveNome(e.item), e]));
  return novos.map((n) => {
    const e = mapa.get(chaveNome(n.item));
    return e
      ? { ...n, fornecedor: n.fornecedor || e.fornecedor || '', nota_fiscal: n.nota_fiscal || e.nota_fiscal || '', data_nf: n.data_nf || e.data_nf || '' }
      : n;
  });
}

export function padFisicoDaPlanilha(itens = []) {
  const out = {};
  itens.forEach((i) => {
    const dados = {};
    if (i.patrimonio) dados.patrimonio = i.patrimonio;
    if (i.localizacao) dados.localizacao = i.localizacao;
    if (i.observacao) dados.observacao = i.observacao;
    if (Object.keys(dados).length) out[chaveNome(i.objeto)] = dados;
  });
  return out;
}

const CAMPOS_CABECALHO = ['numero', 'entidade', 'cnpj', 'vigencia_fim', 'valor_global', 'responsavel'];

export function cabecalhoParaConvenio(cabecalho = {}, convenio = {}) {
  const vazio = (v) => v === undefined || v === null || String(v).trim() === '';
  const patch = {};
  CAMPOS_CABECALHO.forEach((k) => {
    if (!vazio(cabecalho[k]) && vazio(convenio[k])) patch[k] = cabecalho[k];
  });
  return patch;
}