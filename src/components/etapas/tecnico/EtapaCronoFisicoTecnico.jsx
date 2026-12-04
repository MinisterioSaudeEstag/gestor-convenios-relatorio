import React from "react";
import Campo from "@/components/Campo";
import { analisarPlanilha, gerarTextoCronoFisico, secaoTecnico } from "@/lib/modeloTecnico";
import { pct } from "@/utils/planilhaEquipamentos";

const LINK = "text-[11.5px] font-medium text-primary hover:underline";

export default function EtapaCronoFisicoTecnico({ convenio, onChangeTecnico }) {
  const s = secaoTecnico(convenio, "crono_fisico");
  const { resumo } = analisarPlanilha(convenio);
  const sugerido = gerarTextoCronoFisico(convenio);
  const set = (patch) => onChangeTecnico({ crono_fisico: { ...s, ...patch } });

  if (!resumo.autorizado) {
    return (
      <p className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-[12px] text-amber-800">
        Importe a planilha de equipamentos na etapa “Aba Dados” para calcular a execução física.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ["Autorizado", resumo.autorizado],
          ["Adquirido", resumo.adquirido],
          ["Execução física", pct(resumo.pctFisico)],
          ["Preço x plano", resumo.preco],
        ].map(([t, v]) => (
          <div key={t} className="rounded-lg border border-border bg-muted/40 p-2.5">
            <div className="text-[10.5px] text-muted-foreground">{t}</div>
            <div className="num-mono mt-0.5 text-[13px] font-semibold capitalize">{v}</div>
          </div>
        ))}
      </div>
      <p className="text-[11.5px] text-muted-foreground">
        Execução física = equipamentos adquiridos ÷ autorizados × 100, somando os itens da planilha.
      </p>

      <div>
        <Campo
          label="Percentual executado (%)"
          tipo="numero"
          obrigatorio
          valor={s.percentual_execucao}
          onChange={(v) => set({ percentual_execucao: v })}
        />
        {Number(s.percentual_execucao) !== resumo.pctFisico ? (
          <button type="button" className={`${LINK} mt-1.5`} onClick={() => set({ percentual_execucao: resumo.pctFisico })}>
            Usar o valor calculado ({pct(resumo.pctFisico)})
          </button>
        ) : null}
      </div>

      <div>
        <Campo label="Texto da execução física" tipo="textarea" rows={5} obrigatorio valor={s.texto} onChange={(v) => set({ texto: v })} />
        {sugerido && s.texto !== sugerido ? (
          <button type="button" className={`${LINK} mt-1.5`} onClick={() => set({ texto: sugerido })}>
            Usar texto sugerido
          </button>
        ) : null}
      </div>
    </div>
  );
}