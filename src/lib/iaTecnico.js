import {
  CAMPOS_DADOS_TECNICO,
  CAMPOS_DADOS_TECNICO_EXTRA,
  DOCUMENTOS_TECNICO,
  QUESTIONARIOS_TECNICO,
  tecnicoDe,
} from "@/lib/modeloTecnico";
import { ROTULOS_RESPOSTA, TEXTO_RECOMENDACAO_SCNES, formatarData, formatarMoeda } from "@/lib/modelo";

export const chaveIA = (etapaId) => `tecnico_${etapaId}`;

const temValor = (v) => v !== undefined && v !== null && String(v).trim() !== "";
const texto = (v, max = 3000) => {
  const s = typeof v === "number" ? String(v) : typeof v === "string" ? v.trim() : "";
  return s ? s.slice(0, max) : null;
};
const numero = (v) => {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && /^\s*-?\d+([.,]\d+)?\s*$/.test(v)) return Number(v.replace(",", "."));
  return null;
};
const dataISO = (v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.trim()) ? v.trim() : null);
const percentual = (v) => {
  const n = numero(v);
  return n !== null && n >= 0 && n <= 100 ? n : null;
};

const normalizarResposta = (v) => {
  const s = String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
  if (s === "sim") return "sim";
  if (s === "nao") return "nao";
  if (s === "na" || s === "nao se aplica") return "na";
  return null;
};

const mostrar = (tipo, v) => {
  if (!temValor(v)) return "—";
  if (tipo === "moeda") return formatarMoeda(v);
  if (tipo === "data") return formatarData(v);
  return String(v);
};

const item = (id, rotulo, atual, sugerido, aplicar) => ({ id, rotulo, atual: atual || "—", sugerido, aplicar });

const campoSecao = (secao, key, rotulo, valor, atualConv, fmt = (x) => mostrar("texto", x)) =>
  item(`${secao}.${key}`, rotulo, fmt((tecnicoDe(atualConv)[secao] || {})[key]), fmt(valor), (cc) => ({
    tecnico: { [secao]: { ...(tecnicoDe(cc)[secao] || {}), [key]: valor } },
  }));

const chaveNome = (s) => String(s || "").trim().toLowerCase();
export function mesclarSugestao(existentes = [], novos = []) {
  const mapa = new Map(novos.map((n) => [chaveNome(n.item), n]));
  const atualizados = existentes.map((e) => {
    const n = mapa.get(chaveNome(e.item));
    if (!n) return e;
    mapa.delete(chaveNome(e.item));
    return { ...e, ...Object.fromEntries(Object.entries(n).filter(([, v]) => v !== null && v !== "")) };
  });
  return [...atualizados, ...mapa.values()];
}

function camposDados(campos, equipamentos, c) {
  const out = [];
  CAMPOS_DADOS_TECNICO.forEach((f) => {
    if (!temValor(campos[f.key])) return;
    const v =
      f.tipo === "moeda" ? numero(campos[f.key]) : f.tipo === "data" ? dataISO(campos[f.key]) : texto(campos[f.key], f.tipo === "textarea" ? 5000 : 300);
    if (v === null) return;
    out.push(item(f.key, f.label, mostrar(f.tipo, c[f.key]), mostrar(f.tipo, v), () => ({ top: { [f.key]: v } })));
  });
  CAMPOS_DADOS_TECNICO_EXTRA.forEach((f) => {
    if (!temValor(campos[f.key])) return;
    const v = f.tipo === "data" ? dataISO(campos[f.key]) : texto(campos[f.key], 300);
    if (v === null) return;
    const atual = (tecnicoDe(c).dados || {})[f.key];
    out.push(
      item(`dados.${f.key}`, f.label, mostrar(f.tipo, atual), mostrar(f.tipo, v), (cc) => ({
        tecnico: { dados: { ...(tecnicoDe(cc).dados || {}), [f.key]: v } },
      }))
    );
  });

  const itens = (Array.isArray(equipamentos) ? equipamentos : [])
    .map((e) => ({
      item: texto(e?.item, 300),
      quantidade_aprovada: numero(e?.quantidade_aprovada),
      valor_unitario_aprovado: numero(e?.valor_unitario_aprovado),
      quantidade_adquirida: numero(e?.quantidade_adquirida),
      valor_unitario_adquirido: numero(e?.valor_unitario_adquirido),
      fornecedor: texto(e?.fornecedor, 200) ?? "",
      nota_fiscal: texto(e?.nota_fiscal, 100) ?? "",
      data_nf: dataISO(e?.data_nf) ?? "",
    }))
    .filter((e) => e.item)
    .slice(0, 300);
  if (itens.length) {
    out.push(
      item(
        "planilha",
        "Planilha de equipamentos",
        `${(c.planilha || []).length} item(ns) cadastrado(s)`,
        `${itens.length} item(ns): ${itens.slice(0, 4).map((i) => i.item).join("; ")}${itens.length > 4 ? "…" : ""}`,
        (cc) => ({ top: { planilha: mesclarSugestao(cc.planilha || [], itens) } })
      )
    );
  }
  return out;
}

function camposQuestionario(etapaId, campos, c) {
  const secao = tecnicoDe(c)[etapaId] || {};
  const fmt = (r, t) => [r ? ROTULOS_RESPOSTA[r] : null, t].filter(Boolean).join(" — ") || "—";
  return QUESTIONARIOS_TECNICO[etapaId].flatMap((q) => {
    const bruto = campos[q.id];
    const raw =
      typeof bruto === "string"
        ? normalizarResposta(bruto)
          ? { resposta: bruto }
          : { texto: bruto }
        : bruto;
    if (!raw || typeof raw !== "object") return [];
    const resposta = q.tipo === "texto" ? null : normalizarResposta(raw.resposta);
    const tx = texto(raw.texto);
    if (!resposta && !tx) return [];
    const atual = secao[q.id] || {};
    return [
      item(q.id, `${q.id} — ${q.titulo.length > 90 ? `${q.titulo.slice(0, 90)}…` : q.titulo}`, fmt(atual.resposta, atual.texto), fmt(resposta, tx), (cc) => {
        const s = tecnicoDe(cc)[etapaId] || {};
        return {
          tecnico: {
            [etapaId]: {
              ...s,
              [q.id]: { ...(s[q.id] || {}), ...(resposta ? { resposta } : {}), ...(tx ? { texto: tx } : {}) },
            },
          },
        };
      }),
    ];
  });
}

export function montarCampos(etapaId, dados, c) {
  const campos = dados && typeof dados.campos === "object" && dados.campos ? dados.campos : {};
  const out = [];

  if (etapaId === "dados") return camposDados(campos, dados?.equipamentos, c);
  if (etapaId === "fisico" || etapaId === "licitacao") return camposQuestionario(etapaId, campos, c);

  if (etapaId === "crono_fisico") {
    const p = percentual(campos.percentual_execucao);
    if (p !== null) out.push(campoSecao("crono_fisico", "percentual_execucao", "Percentual executado (%)", p, c));
    const t = texto(campos.texto);
    if (t) out.push(campoSecao("crono_fisico", "texto", "Texto da execução física", t, c));
  } else if (etapaId === "pad_fisico") {
    const r = ["conforme", "nao_conforme"].includes(campos.resultado) ? campos.resultado : null;
    const rot = (x) => (x === "conforme" ? "Conforme" : x === "nao_conforme" ? "Não conforme" : "—");
    if (r) out.push(campoSecao("pad_fisico", "resultado", "Resultado da análise", r, c, rot));
    const t = texto(campos.texto);
    if (t) out.push(campoSecao("pad_fisico", "texto", "Descrição da análise", t, c));
  } else if (etapaId === "documentacao") {
    const ids = Array.isArray(campos.conferidos) ? [...new Set(campos.conferidos.filter((i) => DOCUMENTOS_TECNICO.some((d) => d.id === i)))] : [];
    const nomes = (lista) => lista.map((i) => DOCUMENTOS_TECNICO.find((d) => d.id === i)?.label).filter(Boolean).join("; ") || "—";
    if (ids.length)
      out.push(
        item("documentacao.conferidos", "Documentos identificados", nomes((tecnicoDe(c).documentacao || {}).conferidos || []), nomes(ids), (cc) => {
          const s = tecnicoDe(cc).documentacao || {};
          return { tecnico: { documentacao: { ...s, conferidos: [...new Set([...(s.conferidos || []), ...ids])] } } };
        })
      );
    const o = texto(campos.observacoes);
    if (o) out.push(campoSecao("documentacao", "observacoes", "Observações", o, c));
  } else if (etapaId === "conclusao") {
    const f = percentual(campos.execucao_fisica);
    if (f !== null) out.push(campoSecao("conclusao", "execucao_fisica", "Execução física (%)", f, c));
    const fin = percentual(campos.execucao_financeira);
    if (fin !== null) out.push(campoSecao("conclusao", "execucao_financeira", "Execução financeira (%)", fin, c));
    const con = texto(campos.constatacoes, 8000);
    if (con) out.push(campoSecao("conclusao", "constatacoes", "Constatações", con, c));
    let rec = texto(campos.recomendacoes, 8000);
    if (rec && !/SCNES/i.test(rec)) rec = `${TEXTO_RECOMENDACAO_SCNES}\n\n${rec}`; 
    if (rec) out.push(campoSecao("conclusao", "recomendacoes", "Recomendações", rec, c));
  }
  return out;
}

export function combinarAplicacoes(selecionados, convenio) {
  let top = {};
  let tecnico = { ...(convenio.tecnico || {}) };
  selecionados.forEach((campo) => {
    const r = campo.aplicar({ ...convenio, ...top, tecnico }) || {};
    top = { ...top, ...(r.top || {}) };
    tecnico = { ...tecnico, ...(r.tecnico || {}) };
  });
  return { top, tecnico };
}