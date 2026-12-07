import { ROTULOS_RESPOSTA, formatarData, formatarMoeda } from "@/lib/modelo";
import { ESTILO, esc, paragrafos, textoOuTraco } from "@/lib/gerarRelatorio";
import {
  QUESTIONARIOS_TECNICO,
  analisarPadFisico,
  analisarPlanilha,
  gerarIntroTecnica,
  secaoTecnico,
  tecnicoDe,
  verificarDocumentacao,
} from "@/lib/modeloTecnico";
import { TEXTO_RECOMENDACAO_SCNES } from "@/lib/modelo";

const classe = (r) => (r === "sim" ? "sim" : r === "nao" ? "nao" : "na");

function blocoPerguntas(perguntas, respostas = {}) {
  return perguntas
    .map((q) => {
      const r = respostas[q.id] || {};
      const rotulo = ROTULOS_RESPOSTA[r.resposta];
      const tag =
        q.tipo === "texto"
          ? ""
          : rotulo
            ? `<p class="questao-resposta"><span class="tag ${classe(r.resposta)}">${rotulo}</span></p>`
            : `<p class="questao-resposta"><span class="tag pendente">SEM RESPOSTA REGISTRADA</span></p>`;
      return `<div class="questao">
        <p class="questao-titulo"><span class="questao-id">${esc(q.id)}</span> ${esc(q.titulo)}</p>
        ${tag}
        <div class="questao-texto">${r.texto ? paragrafos(r.texto) : q.tipo === "texto" || q.modelo || r.resposta === "nao" ? '<p class="vazio">Sem texto de resposta.</p>' : ""}</div>
      </div>`;
    })
    .join("");
}

function tabelaDados(itens, resumo) {
  if (!itens.length) return '<p class="vazio">Planilha de equipamentos não informada.</p>';
  const corpo = itens
    .map(
      (i) => `<tr><td>${esc(i.item)}</td><td class="num">${i.pad_autorizado}</td><td class="num">${i.adquirido}</td>
      <td class="num">${formatarMoeda(i.valor_unitario)}</td><td class="num">${formatarMoeda(i.valor_total)}</td>
      <td class="num">${formatarMoeda(i.valor_pago)}</td></tr>`
    )
    .join("");
  return `<table class="planilha"><thead><tr><th>Objeto</th><th class="num">PAD Autorizado</th><th class="num">Adquirido</th>
    <th class="num">Valor Unitário</th><th class="num">Valor Total</th><th class="num">Valor Pago</th></tr></thead>
    <tbody>${corpo}<tr><td><strong>TOTAL</strong></td><td class="num"><strong>${resumo.autorizado}</strong></td>
    <td class="num"><strong>${resumo.adquirido}</strong></td><td class="num">—</td>
    <td class="num"><strong>${formatarMoeda(resumo.valorTotal)}</strong></td>
    <td class="num"><strong>${formatarMoeda(resumo.valorPago)}</strong></td></tr></tbody></table>`;
}

function tabelaPad(itens) {
  if (!itens.length) return '<p class="vazio">Nenhum equipamento adquirido.</p>';
  const corpo = itens
    .map(
      (i) => `<tr><td>${esc(i.item)}</td><td>${esc(i.patrimonio || "—")}</td><td>${esc(i.localizacao || "—")}</td>
      <td>${i.situacao === "conforme" ? "✔" : ""}</td>
      <td>${i.situacao === "nao_conforme" ? `✔ ${esc(i.observacao)}` : ""}</td></tr>`
    )
    .join("");
  return `<table class="planilha"><thead><tr><th>Objeto</th><th>Patrimônio</th><th>Localização</th><th>Conforme</th>
    <th>Não conforme</th></tr></thead><tbody>${corpo}</tbody></table>`;
}

export function gerarHtmlRelatorioTecnico(convenio) {
  const c = convenio || {};
  const t = tecnicoDe(c);
  const emissao = new Date().toLocaleDateString("pt-BR");
  const { itens, resumo } = analisarPlanilha(c);
  const crono = secaoTecnico(c, "crono_fisico");
  const pad = secaoTecnico(c, "pad_fisico");
  const doc = secaoTecnico(c, "documentacao");
  const concl = secaoTecnico(c, "conclusao");
  const pads = analisarPadFisico(c);
  const documentos = verificarDocumentacao([], c);

  const cronoHtml = `${crono.percentual_execucao !== undefined && crono.percentual_execucao !== "" ? `<p><strong>Execução física: ${esc(crono.percentual_execucao)}%.</strong></p>` : ""}
    ${crono.texto ? paragrafos(crono.texto) : '<p class="vazio">Texto da execução física não informado.</p>'}`;

  const padHtml = `${pad.resultado ? `<p><strong>${pad.resultado === "conforme" ? "Conforme" : "Não conforme"}.</strong></p>` : ""}
    ${pad.texto ? paragrafos(pad.texto) : '<p class="vazio">Análise física não informada.</p>'}
    ${tabelaPad(pads.itens)}`;

  const docHtml = `<ul>${documentos
    .map((d) => `<li>${d.conferido ? "✔" : "☐"} ${esc(d.label)}${d.obrigatorio ? "" : " (opcional)"}</li>`)
    .join("")}</ul>${doc.observacoes ? paragrafos(doc.observacoes) : ""}`;

  const conclusaoHtml = `<div class="destaque">
      <div class="bloco"><span class="rotulo">Execução física</span><span class="valor">${esc(concl.execucao_fisica || "—")}%</span></div>
      <div class="bloco"><span class="rotulo">Execução financeira</span><span class="valor">${esc(concl.execucao_financeira || "—")}%</span></div>
    </div>
    <h3>C1 — Constatações</h3>
    ${concl.constatacoes ? paragrafos(concl.constatacoes) : '<p class="vazio">Nenhuma constatação registrada.</p>'}
    <h3>C2 — Recomendações</h3>
    ${paragrafos(concl.recomendacoes || TEXTO_RECOMENDACAO_SCNES)}`;

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Relatório Técnico Físico — Convênio ${esc(c.numero || "")}</title>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@300;400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet">
<style>${ESTILO} ul { padding-left: 18px; font-size: 10.5pt; } li { margin-bottom: 4px; }</style>
</head>
<body>
  <div class="cabecalho">
    <div class="orgao"><strong>Ministério da Saúde</strong>Fundo Nacional de Saúde<br>Divisão de Convênios</div>
    <div class="documento">Emitido em ${emissao}<br>${esc(c.processo_sei || "")}</div>
  </div>

  <h1>RELATÓRIO DE ACOMPANHAMENTO TÉCNICO – FÍSICO</h1>
  <p class="subtitulo">Convênio nº ${esc(c.numero || "—")} — ${esc(c.entidade || "—")}</p>

  <div class="meta">
    <div><dt>Entidade convenente</dt><dd>${esc(c.entidade || "—")}</dd></div>
    <div><dt>CNPJ</dt><dd>${esc(c.cnpj || "—")}</dd></div>
    <div><dt>Município / UF</dt><dd>${esc(c.municipio || "—")}</dd></div>
    <div><dt>Vigência</dt><dd>${formatarData(c.vigencia_inicio)} a ${formatarData(c.vigencia_fim)}</dd></div>
    <div><dt>Valor global</dt><dd>${formatarMoeda(c.valor_global)}</dd></div>
    <div><dt>Responsável técnico</dt><dd>${esc(c.responsavel || "—")}</dd></div>
  </div>

  <h2>I — Aba Dados</h2>
  ${paragrafos(gerarIntroTecnica(c))}
  ${tabelaDados(itens, resumo)}

  <h2>II — Questionário Físico</h2>
  ${blocoPerguntas(QUESTIONARIOS_TECNICO.fisico, t.fisico)}

  <h2>III — Crono Físico</h2>
  ${cronoHtml}

  <h2>IV — PAD Físico</h2>
  ${padHtml}

  <h2>V — Processos de Licitação</h2>
  ${blocoPerguntas(QUESTIONARIOS_TECNICO.licitacao, t.licitacao)}

  <h2>VI — Documentação</h2>
  ${docHtml}

  <h2>VII — Conclusão</h2>
  ${conclusaoHtml}

  <div class="assinatura">
    <p class="local">${esc(c.municipio || "Recife")}, ${emissao}.</p>
    <div class="linha">${esc(c.responsavel || "Responsável técnico")}<br>Divisão de Convênios</div>
  </div>

  <div class="rodape">Documento gerado pelo sistema de Acompanhamento de Convênios — Relatório Técnico Físico (7 etapas).</div>
</body>
</html>`;
}

export function nomeArquivoRelatorioTecnico(convenio) {
  const base = String(convenio?.numero || "convenio").replace(/[^\w]+/g, "-");
  return `relatorio-tecnico-fisico-${base}.html`;
}

export function baixarRelatorioTecnico(convenio) {
  const html = gerarHtmlRelatorioTecnico(convenio);
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivoRelatorioTecnico(convenio);
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}