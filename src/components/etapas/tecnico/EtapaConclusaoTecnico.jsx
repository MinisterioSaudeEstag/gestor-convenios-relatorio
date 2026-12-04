import React from "react";
import Campo from "@/components/Campo";
import { gerarConstatacoes, montarConclusao, pctExecucaoFinanceira, analisarPlanilha, secaoTecnico } from "@/lib/modeloTecnico";
import { pct } from "@/utils/planilhaEquipamentos";

const LINK = "text-[11.5px] font-medium text-primary hover:underline";

export default function EtapaConclusaoTecnico({ convenio, onChangeTecnico }) {
  const s = secaoTecnico(convenio, "conclusao");
  const set = (patch) => onChangeTecnico({ conclusao: { ...s, ...patch } });
  const fisico = analisarPlanilha(convenio).resumo.pctFisico;
  const financeiro = pctExecucaoFinanceira(convenio);
  const sugestoes = gerarConstatacoes(convenio);

  const gerar = () => {
    if (s.constatacoes && !window.confirm("Substituir as constatações e recomendações atuais pelas sugeridas?")) return;
    const m = montarConclusao(sugestoes);
    set({ constatacoes: m.constatacoes, recomendacoes: m.recomendacoes });
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Campo label="Execução física (%)" tipo="numero" obrigatorio valor={s.execucao_fisica} onChange={(v) => set({ execucao_fisica: v })} />
          {fisico != null && Number(s.execucao_fisica) !== fisico ? (
            <button type="button" className={`${LINK} mt-1.5`} onClick={() => set({ execucao_fisica: fisico })}>
              Usar o valor calculado ({pct(fisico)})
            </button>
          ) : null}
        </div>
        <div>
          <Campo label="Execução financeira (%)" tipo="numero" obrigatorio valor={s.execucao_financeira} onChange={(v) => set({ execucao_financeira: v })} />
          {financeiro != null && Number(s.execucao_financeira) !== financeiro ? (
            <button type="button" className={`${LINK} mt-1.5`} onClick={() => set({ execucao_financeira: financeiro })}>
              Usar o valor calculado ({pct(financeiro)}, valor executado ÷ valor global)
            </button>
          ) : null}
        </div>
      </div>

      <div className="rounded-[var(--radius)] border border-emerald-200 bg-emerald-50/60 px-4 py-3">
        <p className="text-[12px] font-medium text-emerald-900">
          {sugestoes.length
            ? `${sugestoes.length} constatação(ões) sugerida(s) pela análise da planilha e do PAD Físico.`
            : "Nenhuma irregularidade detectada automaticamente."}
        </p>
        <button type="button" className={`${LINK} mt-1`} onClick={gerar}>
          Gerar constatações e recomendações sugeridas
        </button>
        <p className="mt-1 text-[11px] text-emerald-800/80">Revise e ajuste o texto antes de validar.</p>
      </div>

      <Campo label="C1 — Constatações" tipo="textarea" rows={8} obrigatorio valor={s.constatacoes} onChange={(v) => set({ constatacoes: v })}
        dica="Registre individualmente qualquer irregularidade. Sem irregularidades, registre que não foram identificadas." />
      <Campo label="C2 — Recomendações" tipo="textarea" rows={8} obrigatorio valor={s.recomendacoes} onChange={(v) => set({ recomendacoes: v })}
        dica="Uma recomendação para cada constatação. A recomendação do SCNES/TCU é obrigatória em todos os relatórios." />
    </div>
  );
}