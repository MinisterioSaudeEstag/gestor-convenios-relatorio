import {
  CAMPOS_DADOS,
  QUESTIONARIO_LICITACAO,
  TEXTO_RECOMENDACAO_SCNES,
  TIPOS_DOCUMENTO,
  formatarMoeda,
  formatarData,
} from "@/lib/modelo";

export const ETAPAS_TECNICO = [
  { id: "dados", numeral: "I", romano: "SEÇÃO I", titulo: "Aba Dados", descricao: "Identificação, valores e planilha de equipamentos" },
  { id: "fisico", numeral: "II", romano: "SEÇÃO II", titulo: "Questionário Físico", descricao: "Perguntas F1 a F7" },
  { id: "crono_fisico", numeral: "III", romano: "SEÇÃO III", titulo: "Crono Físico", descricao: "Percentual de execução física" },
  { id: "pad_fisico", numeral: "IV", romano: "SEÇÃO IV", titulo: "PAD Físico", descricao: "Patrimônio, localização e conformidade" },
  { id: "licitacao", numeral: "V", romano: "SEÇÃO V", titulo: "Processos de Licitação", descricao: "Perguntas L1 a L5" },
  { id: "documentacao", numeral: "VI", romano: "SEÇÃO VI", titulo: "Documentação", descricao: "Conferência dos documentos do processo" },
  { id: "conclusao", numeral: "VII", romano: "SEÇÃO VII", titulo: "Conclusão", descricao: "Constatações e recomendações" },
];

export const CAMPOS_DADOS_TECNICO = CAMPOS_DADOS.filter(
  (c) => !["oficio_circular", "nota_tecnica"].includes(c.key)
);

export const CAMPOS_DADOS_TECNICO_EXTRA = [
  { key: "execucao_inicio", label: "Execução — início (1ª nota fiscal)", tipo: "data", col: 1, sugerirDaPlanilha: "primeiraNF" },
  { key: "execucao_fim", label: "Execução — fim (última entrega)", tipo: "data", col: 1, sugerirDaPlanilha: "ultimaNF" },
  { key: "parecer_merito", label: "Parecer Técnico de Mérito (SEI nº)", tipo: "texto", obrigatorio: true, placeholder: "0000000000", col: 1 },
];

export const QUESTIONARIO_FISICO_TECNICO = [
  {
    id: "F1",
    titulo: "As etapas foram/estão sendo executadas de acordo com a quantidade e períodos programados conforme Plano de Trabalho aprovado?",
    tipo: "status",
    orientacao:
      "Compare, na planilha de equipamentos, as quantidades adquiridas com as autorizadas. Se NÃO: a justificativa é obrigatória — identifique os equipamentos em desacordo e descreva a divergência.",
  },
  {
    id: "F2",
    titulo:
      "O objeto do convênio foi executado de acordo com a meta e a etapa de execução previstas no Plano de Trabalho?",
    tipo: "texto",
    modelo:
      "O objeto do convênio foi executado de acordo com a [ÚNICA / Nº DE METAS] meta(s) e [ÚNICA / Nº DE ETAPAS] etapa(s) de execução previstas no Plano de Trabalho. Meta e etapa prevista de [DD/MM/AAAA] a [DD/MM/AAAA]. Execução de [DD/MM/AAAA] a [DD/MM/AAAA].",
    orientacao:
      "Plano de Trabalho → Crono Físico: quantidade de metas e etapas. As datas de execução vêm da primeira e da última nota fiscal da planilha e podem ser ajustadas na Aba Dados.",
  },
  {
    id: "F3",
    titulo:
      "O objeto do instrumento está sendo/foi executado na mesma localidade e endereço especificados no Projeto e Plano de Trabalho aprovado?",
    tipo: "status",
    sugestao: "sim",
    orientacao:
      "Confronte o endereço do Plano de Trabalho com o local dos bens nas fotos georreferenciadas do Fiscalgov.",
  },
  {
    id: "F4",
    titulo: "A fornecedora que está realizando ou realizou o objeto do instrumento é a mesma que celebrou o contrato?",
    tipo: "status",
    orientacao:
      "O contrato e as notas fiscais devem estar na aba Processo de Execução do Transferegov. Se não estiverem, registre constatação e recomendação.",
  },
  {
    id: "F5",
    titulo:
      "O objeto do instrumento em execução/executado obteve aprovação das instâncias legais pertinentes ao objeto conveniado?",
    tipo: "status",
    sugestao: "na",
    orientacao: "Aplicável a obras. Para aquisição de equipamentos, em regra, NÃO SE APLICA.",
  },
  {
    id: "F6",
    titulo:
      "Foi utilizado algum tipo de identificação de forma a promover a publicidade quanto às informações e recursos do instrumento?",
    tipo: "status",
    orientacao: "Verifique o registro fotográfico: plaquetas de patrimônio e identificação do convênio nos equipamentos.",
  },
  {
    id: "F7",
    titulo:
      "As informações e os documentos relativos ao instrumento, bem como locais de execução do objeto, estão à disposição para acesso do concedente e dos órgãos de controle?",
    tipo: "status",
    sugestao: "sim",
    orientacao: "Os documentos estão disponíveis no Transferegov, então a resposta esperada é SIM.",
  },
];

export const QUESTIONARIO_LICITACAO_TECNICO = [
  ...QUESTIONARIO_LICITACAO.filter((q) => q.id !== "L5"),
  {
    id: "L5",
    titulo: "Existe enquadramento entre o objeto conveniado e o efetivamente licitado?",
    tipo: "status",
    modelo:
      "Quanto à análise, sua execução física foi realizada por meio da análise dos documentos inseridos no Transferegov e do Parecer Técnico de Mérito (SEI nº [Nº DO PARECER]). Foi apresentado pelo Convenente o Parecer de avaliação das propostas, bem como a Declaração de Conformidade dos equipamentos.",
    orientacao:
      "Mencione o parecer da engenharia clínica, a declaração de compatibilidade da especificação e a nota técnica (SEI nº), todos com datas.",
  },
];

export const QUESTIONARIOS_TECNICO = {
  fisico: QUESTIONARIO_FISICO_TECNICO,
  licitacao: QUESTIONARIO_LICITACAO_TECNICO,
};

export const TIPOS_DOCUMENTO_TECNICO = [
  ...TIPOS_DOCUMENTO,
  { value: "relatorio_fotografico", label: "Relatório fotográfico (Fiscalgov)" },
];

export const DOCUMENTOS_TECNICO = [
  { id: "plano_trabalho", label: "Plano de Trabalho aprovado e PAD", tipo: "plano_trabalho", obrigatorio: true },
  { id: "edital", label: "Edital, atas e termo de homologação (com publicação no DOU)", tipo: "edital", obrigatorio: true },
  { id: "contrato", label: "Contratos firmados com os fornecedores", tipo: "contrato", obrigatorio: true },
  { id: "nota_fiscal", label: "Notas fiscais dos equipamentos", tipo: "nota_fiscal", obrigatorio: true },
  { id: "parecer_juridico", label: "Parecer Jurídico e declarações de conformidade e de compatibilidade", tipo: "parecer", obrigatorio: true },
  { id: "parecer_merito", label: "Parecer Técnico de Mérito / engenharia clínica", tipo: "parecer", obrigatorio: true },
  { id: "relatorio_fotografico", label: "Relatório fotográfico georreferenciado (Fiscalgov)", tipo: "relatorio_fotografico", obrigatorio: true },
  { id: "comprovantes_pagamento", label: "Comprovantes de pagamento", tipo: "extrato_bancario", obrigatorio: false },
];

export function verificarDocumentacao(documentos = [], convenio = null) {
  const conferidos = tecnicoDe(convenio).documentacao?.conferidos || [];
  const contagem = {};
  documentos.forEach((d) => {
    contagem[d.tipo] = (contagem[d.tipo] || 0) + 1;
  });
  const usados = {};
  return DOCUMENTOS_TECNICO.map((item) => {
    usados[item.tipo] = (usados[item.tipo] || 0) + 1;
    return {
      ...item,
      anexado: (contagem[item.tipo] || 0) >= usados[item.tipo],
      conferido: conferidos.includes(item.id),
    };
  });
}

const temValor = (v) => v !== undefined && v !== null && String(v).trim() !== "";
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const arred = (n) => Math.round(n * 100) / 100;
const fmtNum = (n) => Number(n).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pctDe = (feitos, total) => (total ? Math.round((feitos / total) * 100) : 0);
const moeda = (v, ph = "[VALOR]") => (temValor(v) ? formatarMoeda(v) : `R$ ${ph}`);
const data = (v, ph = "[DD/MM/AAAA]") => (temValor(v) ? formatarData(v) : ph);
const chaveItem = (nome) => String(nome || "").trim().toLowerCase();

export const tecnicoDe = (convenio) => (convenio && convenio.tecnico) || {};

export function statusDe(pct) {
  if (pct >= 100) return "concluida";
  if (pct > 0) return "em_andamento";
  return "pendente";
}

export function analisarPlanilha(convenio) {
  const itens = ((convenio && convenio.planilha) || [])
    .filter((i) => temValor(i.item))
    .map((i) => {
      const autorizado = num(i.quantidade_aprovada);
      const adquirido = num(i.quantidade_adquirida);
      const unitAprovado = num(i.valor_unitario_aprovado);
      const temPrecoPago = temValor(i.valor_unitario_adquirido);
      const unitPago = temPrecoPago ? num(i.valor_unitario_adquirido) : unitAprovado;
      const dif = adquirido > 0 && temPrecoPago ? arred(unitPago - unitAprovado) : 0;
      return {
        item: String(i.item).trim(),
        chave: chaveItem(i.item),
        pad_autorizado: autorizado,
        adquirido,
        valor_unitario: unitAprovado,
        valor_total: arred(autorizado * unitAprovado),
        valor_pago: arred(adquirido * unitPago),
        unitario_pago: unitPago,
        preco: dif > 0 ? "superior" : dif < 0 ? "inferior" : "igual",
        excedente: dif > 0 ? arred(dif * adquirido) : 0,
        fornecedor: i.fornecedor || "",
        nota_fiscal: i.nota_fiscal || "",
        data_nf: i.data_nf || "",
      };
    });

  const soma = (fn) => arred(itens.reduce((a, i) => a + fn(i), 0));
  const datas = itens.map((i) => i.data_nf).filter((d) => /^\d{4}-\d{2}-\d{2}/.test(d || "")).sort();
  const superiores = itens.filter((i) => i.preco === "superior");
  const inferiores = itens.filter((i) => i.preco === "inferior");

  const resumo = {
    autorizado: soma((i) => i.pad_autorizado),
    adquirido: soma((i) => i.adquirido),
    valorTotal: soma((i) => i.valor_total),
    valorPago: soma((i) => i.valor_pago),
    naoAdquiridos: itens.filter((i) => i.adquirido === 0),
    parciais: itens.filter((i) => i.adquirido > 0 && i.adquirido < i.pad_autorizado),
    superiores,
    excedenteTotal: soma((i) => i.excedente),
    preco: superiores.length ? "superior" : inferiores.length ? "inferior" : "igual",
    primeiraNF: datas[0] || "",
    ultimaNF: datas[datas.length - 1] || "",
  };
  resumo.pctFisico = resumo.autorizado ? arred((resumo.adquirido / resumo.autorizado) * 100) : null;
  return { itens, resumo };
}

export function valorExecutadoDe(convenio) {
  if (temValor(convenio?.valor_executado)) return Number(convenio.valor_executado);
  const pago = analisarPlanilha(convenio).resumo.valorPago;
  return pago > 0 ? pago : null;
}

export function pctExecucaoFinanceira(convenio) {
  const exec = valorExecutadoDe(convenio);
  const global = Number(convenio?.valor_global);
  return exec != null && global > 0 ? arred((exec / global) * 100) : null;
}

export function parsePatrimonios(texto) {
  return String(texto || "")
    .split(/[\s,;/]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function analisarPadFisico(convenio) {
  const salvos = tecnicoDe(convenio).pad_fisico?.itens || {};
  const itens = analisarPlanilha(convenio)
    .itens.filter((i) => i.adquirido > 0)
    .map((it) => {
      const r = salvos[it.chave] || {};
      const pats = parsePatrimonios(r.patrimonio);
      const unicos = [...new Set(pats)];
      const repetidos = [...new Set(pats.filter((p, idx) => pats.indexOf(p) !== idx))];
      const preenchido = temValor(r.patrimonio) || temValor(r.localizacao) || temValor(r.situacao);
      const problemas = [];
      if (!pats.length) problemas.push("patrimônio não informado");
      else if (unicos.length !== it.adquirido)
        problemas.push(`${unicos.length} patrimônio(s) informado(s) para ${it.adquirido} unidade(s) adquirida(s)`);
      if (repetidos.length) problemas.push(`número(s) repetido(s): ${repetidos.join(", ")}`);
      if (!temValor(r.localizacao)) problemas.push("localização não informada");
      return {
        ...it,
        patrimonio: r.patrimonio || "",
        localizacao: r.localizacao || "",
        situacao: r.situacao || "", 
        observacao: r.observacao || "",
        preenchido,
        problemas,
      };
    });

  const revisados = itens.length > 0 && itens.every((i) => i.situacao);
  const naoConformes = itens.filter((i) => i.situacao === "nao_conforme");
  const resultadoSugerido = revisados ? (naoConformes.length ? "nao_conforme" : "conforme") : "";
  const textoSugerido = !revisados
    ? ""
    : naoConformes.length
      ? naoConformes.map((i) => `${i.item}: ${i.observacao || "[DESCREVER A INCONFORMIDADE]"}`).join("\n")
      : "Não foram identificadas inconformidades na execução desse item.\nAnálise baseada na planilha de equipamentos.";
  return { itens, revisados, resultadoSugerido, textoSugerido };
}

export function gerarIntroTecnica(c = {}) {
  const exec = valorExecutadoDe(c);
  return [
    `Trata-se da elaboração de Relatório de Acompanhamento Técnico – Físico referente ao cumprimento do objeto do convênio nº ${c.numero || "[Nº/ANO]"} da ${c.entidade || "[NOME DA ENTIDADE CONVENENTE]"}, cujo objeto é ${(c.objeto || "[OBJETO DO CONVÊNIO]").toUpperCase()} com valor global ${moeda(c.valor_global)}, sendo ${moeda(c.valor_concedente)} do concedente e ${moeda(c.valor_contrapartida)} de contrapartida. Sendo executado ${moeda(exec)}.`,
    "Sendo assim, seguindo as determinações da Portaria Interministerial nº 424, de 30 de dezembro de 2016 e alterações, recomenda-se que esse acompanhamento físico do objeto do instrumento seja realizado por meio de fotos georreferenciadas por intermédio do aplicativo Fiscalgov.",
  ].join("\n\n");
}

export function gerarTextoCronoFisico(c) {
  const { resumo } = analisarPlanilha(c);
  if (!resumo.autorizado) return "";
  const equip =
    resumo.adquirido === resumo.autorizado
      ? `todos os ${resumo.autorizado} equipamentos`
      : `${resumo.adquirido} dos ${resumo.autorizado} equipamentos`;
  return `A execução física foi de ${fmtNum(resumo.pctFisico)}% com a aquisição de ${equip} previstos com preço ${resumo.preco} ao presente no plano de trabalho, conforme Planilha de Equipamentos em Anexo na Aba Dados deste Relatório.`;
}

export function gerarTextoPergunta(c, perguntaId) {
  const d = tecnicoDe(c).dados || {};
  const { resumo } = analisarPlanilha(c);

  if (perguntaId === "F2") {
    return `O objeto do convênio foi executado de acordo com a [ÚNICA / Nº DE METAS] meta(s) e [ÚNICA / Nº DE ETAPAS] etapa(s) de execução previstas no Plano de Trabalho. Meta e etapa prevista de ${data(c?.vigencia_inicio)} a ${data(c?.vigencia_fim)}. Execução de ${data(d.execucao_inicio || resumo.primeiraNF)} a ${data(d.execucao_fim || resumo.ultimaNF)}.`;
  }
  if (perguntaId === "L4") {
    const base = "As despesas estão descritas na Planilha de equipamentos na aba Dados deste relatório.";
    if (!resumo.superiores.length)
      return `${base} Os preços licitados são iguais ou inferiores aos preços do plano de trabalho aprovado.`;
    const lista = resumo.superiores
      .map((i) => `${i.item} (aprovado ${formatarMoeda(i.valor_unitario)}; adquirido ${formatarMoeda(i.unitario_pago)})`)
      .join("; ");
    return `${base} Foram identificados preços superiores aos do plano de trabalho nos itens: ${lista}.`;
  }
  if (perguntaId === "L5") {
    const q = QUESTIONARIO_LICITACAO_TECNICO.find((x) => x.id === "L5");
    return q.modelo.replace("[Nº DO PARECER]", d.parecer_merito || "[Nº DO PARECER]");
  }
  return "";
}

export function dicasTecnico(c) {
  const { resumo, itens } = analisarPlanilha(c);
  const dicas = { F1: [], F4: [], L4: [] };
  if (resumo.naoAdquiridos.length)
    dicas.F1.push(`Itens não adquiridos: ${resumo.naoAdquiridos.map((i) => `${i.item} (${i.pad_autorizado} un.)`).join("; ")}.`);
  if (resumo.parciais.length)
    dicas.F1.push(`Itens adquiridos em quantidade menor que a autorizada: ${resumo.parciais.map((i) => i.item).join("; ")}.`);
  const semNF = itens.filter((i) => i.adquirido > 0 && (!i.fornecedor || !i.nota_fiscal));
  if (semNF.length) dicas.F4.push(`Sem fornecedor ou nota fiscal na planilha: ${semNF.map((i) => i.item).join("; ")}.`);
  if (resumo.superiores.length)
    dicas.L4.push(`Preço acima do plano de trabalho: ${resumo.superiores.map((i) => i.item).join("; ")}.`);
  return dicas;
}

export function gerarConstatacoes(c) {
  const { resumo } = analisarPlanilha(c);
  const lista = [];

  resumo.superiores.forEach((i) =>
    lista.push({
      id: `preco:${i.chave}`,
      constatacao: `Foi constatada a aquisição de ${i.adquirido} unidade(s) de ${i.item} por valor superior ao aprovado no Plano de Trabalho. Valor unitário aprovado: ${formatarMoeda(i.valor_unitario)}; adquirido: ${formatarMoeda(i.unitario_pago)}. Valor excedente: ${formatarMoeda(i.excedente)}.`,
      recomendacao: `Recomenda-se que a entidade apresente justificativa ou regularize o valor excedente de ${formatarMoeda(i.excedente)} referente ao item ${i.item}.`,
    })
  );

  resumo.naoAdquiridos.forEach((i) =>
    lista.push({
      id: `nao_adquirido:${i.chave}`,
      constatacao: `Não foi identificada a aquisição do item ${i.item}, previsto no Plano de Aplicação Detalhado (${i.pad_autorizado} unidade(s); valor total aprovado de ${formatarMoeda(i.valor_total)}).`,
      recomendacao: `Recomenda-se que a entidade esclareça a não aquisição do item ${i.item}.`,
    })
  );

  resumo.parciais.forEach((i) =>
    lista.push({
      id: `parcial:${i.chave}`,
      constatacao: `O item ${i.item} foi adquirido em quantidade inferior à prevista: ${i.adquirido} de ${i.pad_autorizado} unidade(s).`,
      recomendacao: `Recomenda-se que a entidade esclareça a diferença de quantidade do item ${i.item}.`,
    })
  );

  analisarPadFisico(c).itens
    .filter((i) => i.preenchido && i.problemas.length)
    .forEach((i) =>
      lista.push({
        id: `pad:${i.chave}`,
        constatacao: `Item ${i.item}: ${i.problemas.join("; ")}.`,
        recomendacao: `Recomenda-se a regularização da identificação patrimonial e da localização do item ${i.item}.`,
      })
    );

  return lista;
}

export function montarConclusao(constatacoes = []) {
  const numerar = (arr) => arr.map((t, i) => `${i + 1}) ${t}`).join("\n\n");
  return {
    constatacoes: constatacoes.length
      ? numerar(constatacoes.map((x) => x.constatacao))
      : "Não foram identificadas irregularidades na execução física do convênio.",
    recomendacoes: [TEXTO_RECOMENDACAO_SCNES, ...constatacoes.map((x) => x.recomendacao)].join("\n\n"),
  };
}

export function respostasIniciaisTecnico(etapaId) {
  const respostas = {};
  (QUESTIONARIOS_TECNICO[etapaId] || []).forEach((q) => {
    respostas[q.id] = { resposta: q.sugestao || "", texto: "" };
  });
  return respostas;
}

export function tecnicoInicial() {
  return {
    dados: { execucao_inicio: "", execucao_fim: "", parecer_merito: "" },
    fisico: respostasIniciaisTecnico("fisico"),
    crono_fisico: { percentual_execucao: "", texto: "" },
    pad_fisico: { resultado: "", texto: "", itens: {} },
    licitacao: respostasIniciaisTecnico("licitacao"),
    documentacao: { conferidos: [], observacoes: "" },
    conclusao: {
      execucao_fisica: "",
      execucao_financeira: "",
      constatacoes: "",
      recomendacoes: TEXTO_RECOMENDACAO_SCNES,
    },
  };
}

export function secaoTecnico(convenio, chave) {
  return { ...(tecnicoInicial()[chave] || {}), ...(tecnicoDe(convenio)[chave] || {}) };
}

function perguntaCompleta(q, r) {
  if (!r) return false;
  if (q.tipo === "texto") return temValor(r.texto);
  if (!temValor(r.resposta)) return false;
  return q.modelo || r.resposta === "nao" ? temValor(r.texto) : true;
}

export function calcularProgressoTecnico(convenio) {
  const c = convenio || {};
  const t = tecnicoDe(c);
  const v = {};

  const obrig = CAMPOS_DADOS_TECNICO.filter((f) => f.obrigatorio);
  const extra = CAMPOS_DADOS_TECNICO_EXTRA.filter((f) => f.obrigatorio);
  const feitosDados =
    obrig.filter((f) => temValor(c[f.key])).length +
    extra.filter((f) => temValor((t.dados || {})[f.key])).length +
    (analisarPlanilha(c).itens.length ? 1 : 0);
  v.dados = pctDe(feitosDados, obrig.length + extra.length + 1);

  ["fisico", "licitacao"].forEach((etapa) => {
    const respostas = t[etapa] || {};
    const perguntas = QUESTIONARIOS_TECNICO[etapa];
    v[etapa] = pctDe(perguntas.filter((q) => perguntaCompleta(q, respostas[q.id])).length, perguntas.length);
  });

  const crono = t.crono_fisico || {};
  v.crono_fisico = pctDe((temValor(crono.percentual_execucao) ? 1 : 0) + (temValor(crono.texto) ? 1 : 0), 2);

  const pad = t.pad_fisico || {};
  v.pad_fisico = pctDe(
    (temValor(pad.resultado) ? 1 : 0) + (temValor(pad.texto) ? 1 : 0) + (analisarPadFisico(c).revisados ? 1 : 0),
    3
  );

  const conferidos = (t.documentacao || {}).conferidos || [];
  const docsObrig = DOCUMENTOS_TECNICO.filter((d) => d.obrigatorio);
  v.documentacao = pctDe(docsObrig.filter((d) => conferidos.includes(d.id)).length, docsObrig.length);

  const concl = secaoTecnico(c, "conclusao");
  const recomendacaoOk =
    temValor(concl.recomendacoes) &&
    (temValor(concl.constatacoes) || String(concl.recomendacoes).trim() !== TEXTO_RECOMENDACAO_SCNES);
  v.conclusao = pctDe(
    [concl.execucao_fisica, concl.execucao_financeira, concl.constatacoes].filter(temValor).length +
      (recomendacaoOk ? 1 : 0),
    4
  );

  return ETAPAS_TECNICO.map((etapa) => {
    const pct = v[etapa.id] ?? 0;
    return { id: etapa.id, pct, status: statusDe(pct) };
  });
}

export function progressoGeralTecnico(convenio) {
  const etapas = calcularProgressoTecnico(convenio);
  return Math.round(etapas.reduce((acc, e) => acc + e.pct, 0) / etapas.length);
}

export function pendenciasDaEtapaTecnico(convenio, etapaId) {
  const c = convenio || {};
  const t = tecnicoDe(c);
  const p = [];

  if (etapaId === "dados") {
    CAMPOS_DADOS_TECNICO.filter((f) => f.obrigatorio && !temValor(c[f.key])).forEach((f) => p.push(f.label));
    CAMPOS_DADOS_TECNICO_EXTRA.filter((f) => f.obrigatorio && !temValor((t.dados || {})[f.key])).forEach((f) =>
      p.push(f.label)
    );
    if (!analisarPlanilha(c).itens.length) p.push("Planilha de equipamentos");
  } else if (QUESTIONARIOS_TECNICO[etapaId]) {
    QUESTIONARIOS_TECNICO[etapaId].forEach((q) => {
      const r = (t[etapaId] || {})[q.id] || {};
      if (q.tipo === "texto") {
        if (!temValor(r.texto)) p.push(`${q.id} — texto da resposta`);
      } else if (!temValor(r.resposta)) p.push(`${q.id} — resposta`);
      else if ((q.modelo || r.resposta === "nao") && !temValor(r.texto))
        p.push(`${q.id} — ${r.resposta === "nao" ? "justificativa" : "texto da resposta"}`);
    });
  } else if (etapaId === "crono_fisico") {
    if (!temValor((t.crono_fisico || {}).percentual_execucao)) p.push("Percentual executado");
    if (!temValor((t.crono_fisico || {}).texto)) p.push("Texto da execução física");
  } else if (etapaId === "pad_fisico") {
    const pad = t.pad_fisico || {};
    const { itens, revisados } = analisarPadFisico(c);
    if (!revisados) p.push(`Situação dos itens (${itens.filter((i) => !i.situacao).length || itens.length} pendente(s))`);
    if (!temValor(pad.resultado)) p.push("Resultado da análise");
    if (!temValor(pad.texto)) p.push("Descrição da análise");
  } else if (etapaId === "documentacao") {
    const conferidos = (t.documentacao || {}).conferidos || [];
    DOCUMENTOS_TECNICO.filter((d) => d.obrigatorio && !conferidos.includes(d.id)).forEach((d) => p.push(d.label));
  } else if (etapaId === "conclusao") {
    const concl = secaoTecnico(c, "conclusao");
    if (!temValor(concl.execucao_fisica)) p.push("Execução física (%)");
    if (!temValor(concl.execucao_financeira)) p.push("Execução financeira (%)");
    if (!temValor(concl.constatacoes)) p.push("Constatações");
    if (!temValor(concl.recomendacoes)) p.push("Recomendações");
  }
  return p;
}

export const MODELO_TECNICO = {
  id: "tecnico_fisico",
  rotulo: "Técnico Físico",
  etapas: ETAPAS_TECNICO,
  calcularProgresso: calcularProgressoTecnico,
  progressoGeral: progressoGeralTecnico,
  pendenciasDaEtapa: pendenciasDaEtapaTecnico,
};