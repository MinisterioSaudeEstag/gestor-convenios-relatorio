import React from "react";
import PerguntaCard from "@/components/PerguntaCard";
import Campo from "@/components/Campo";
import { QUESTIONARIOS_TECNICO, dicasTecnico, gerarTextoPergunta, tecnicoDe } from "@/lib/modeloTecnico";

function PerguntaTexto({ pergunta, resposta, textoSugerido, onTexto }) {
  return (
    <div className="rounded-[var(--radius)] border border-border bg-card p-4">
      <div className="flex items-start gap-2.5">
        <span className="num-mono mt-0.5 rounded border border-primary/20 bg-primary/10 px-1.5 py-0.5 text-[10.5px] font-semibold text-primary">
          {pergunta.id}
        </span>
        <p className="text-[13px] font-medium leading-snug">{pergunta.titulo}</p>
      </div>
      {pergunta.orientacao ? (
        <p className="mt-2 rounded-md border-l-4 border-slate-300 bg-muted/40 px-3 py-2 text-[11.5px] leading-relaxed text-muted-foreground">
          {pergunta.orientacao}
        </p>
      ) : null}
      <div className="mt-3">
        <Campo label="Texto da resposta" tipo="textarea" rows={5} valor={resposta.texto} onChange={onTexto} />
        {textoSugerido ? (
          <button
            type="button"
            onClick={() => onTexto(textoSugerido)}
            className="mt-1.5 text-[11.5px] font-medium text-primary hover:underline"
          >
            Usar texto sugerido
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** Questionários do Técnico Físico: etapa="fisico" (F1 a F7) ou etapa="licitacao" (L1 a L5). */
export default function EtapaQuestionarioTecnico({ etapa, convenio, onChangeTecnico }) {
  const respostas = tecnicoDe(convenio)[etapa] || {};
  const perguntas = QUESTIONARIOS_TECNICO[etapa];
  const dicas = dicasTecnico(convenio);

  const atualizar = (perguntaId, campo, valor) =>
    onChangeTecnico({
      [etapa]: { ...respostas, [perguntaId]: { ...(respostas[perguntaId] || {}), [campo]: valor } },
    });

  return (
    <div className="space-y-3">
      {perguntas.map((q) => {
        const r = respostas[q.id] || {};
        const gerado = gerarTextoPergunta(convenio, q.id);
        return (
          <div key={q.id} className="space-y-2">
            {q.tipo === "texto" ? (
              <PerguntaTexto
                pergunta={q}
                resposta={r}
                textoSugerido={gerado || q.modelo}
                onTexto={(v) => atualizar(q.id, "texto", v)}
              />
            ) : (
              <PerguntaCard
                pergunta={{ ...q, modelo: gerado || q.modelo }}
                resposta={r}
                onResposta={(campo, valor) => atualizar(q.id, campo, valor)}
              />
            )}
            
            {q.tipo !== "texto" && !q.modelo && r.resposta === "nao" ? (
              <Campo
                label={`${q.id} — justificativa`}
                tipo="textarea"
                rows={3}
                obrigatorio
                valor={r.texto}
                onChange={(v) => atualizar(q.id, "texto", v)}
              />
            ) : null}

            {(dicas[q.id] || []).map((d, i) => (
              <p key={i} className="rounded-md border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11.5px] leading-relaxed text-amber-800">
                {d}
              </p>
            ))}
          </div>
        );
      })}
    </div>
  );
}