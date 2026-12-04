import React from "react";
import Campo from "@/components/Campo";
import { analisarPadFisico, secaoTecnico } from "@/lib/modeloTecnico";

const LINK = "text-[11.5px] font-medium text-primary hover:underline";
const PILULA = "rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-colors";
const ATIVO = {
  conforme: "border-emerald-300 bg-emerald-50 text-emerald-800",
  nao_conforme: "border-red-300 bg-red-50 text-red-700",
};
const OFF = "border-border bg-card text-muted-foreground hover:text-foreground";

export default function EtapaPadFisicoTecnico({ convenio, onChangeTecnico }) {
  const s = secaoTecnico(convenio, "pad_fisico");
  const { itens, revisados, resultadoSugerido, textoSugerido } = analisarPadFisico(convenio);

  const setItem = (chave, patch) =>
    onChangeTecnico({
      pad_fisico: { ...s, itens: { ...(s.itens || {}), [chave]: { ...((s.itens || {})[chave] || {}), ...patch } } },
    });
  const set = (patch) => onChangeTecnico({ pad_fisico: { ...s, ...patch } });

  if (!itens.length) {
    return (
      <p className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-[12px] text-amber-800">
        Nenhum equipamento adquirido na planilha. Importe a planilha na etapa “Aba Dados”.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <p className="text-[12px] leading-relaxed text-muted-foreground">
          Somente itens com quantidade adquirida maior que zero. Informe os números de patrimônio separados por
          vírgula; o sistema confere a quantidade e avisa sobre números repetidos.
        </p>
        {itens.map((i) => (
          <div key={i.chave} className="rounded-[var(--radius)] border border-border bg-muted/25 p-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-[13px] font-medium">{i.item}</p>
              <span className="num-mono text-[11px] text-muted-foreground">
                {i.adquirido} un. adquirida(s) · {i.patrimonios.length} patrimônio(s)
              </span>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Campo label="Patrimônio" tipo="textarea" rows={2} valor={i.patrimonio} placeholder="630, 682, 683" onChange={(v) => setItem(i.chave, { patrimonio: v })} />
              <Campo label="Localização" tipo="textarea" rows={2} valor={i.localizacao} placeholder="Setor / leito" onChange={(v) => setItem(i.chave, { localizacao: v })} />
            </div>
            {i.preenchido && i.problemas.length ? (
              <ul className="mt-2 space-y-0.5 text-[11.5px] text-amber-800">
                {i.problemas.map((p) => (
                  <li key={p}>⚠ {p}</li>
                ))}
              </ul>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              {[["conforme", "Conforme"], ["nao_conforme", "Não conforme"]].map(([v, rot]) => (
                <button key={v} type="button" onClick={() => setItem(i.chave, { situacao: v })} className={`${PILULA} ${i.situacao === v ? ATIVO[v] : OFF}`}>
                  {rot}
                </button>
              ))}
            </div>
            {i.situacao === "nao_conforme" ? (
              <Campo className="mt-3" label="Descreva a inconformidade" tipo="textarea" rows={2} valor={i.observacao} onChange={(v) => setItem(i.chave, { observacao: v })} />
            ) : null}
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <div>
          <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">Resultado da análise <span className="text-destructive">*</span></p>
          <div className="flex flex-wrap gap-2">
            {[["conforme", "Conforme"], ["nao_conforme", "Não conforme"]].map(([v, rot]) => (
              <button key={v} type="button" onClick={() => set({ resultado: v })} className={`${PILULA} ${s.resultado === v ? ATIVO[v] : OFF}`}>
                {rot}
              </button>
            ))}
          </div>
          {revisados && s.resultado !== resultadoSugerido ? (
            <button type="button" className={`${LINK} mt-1.5`} onClick={() => set({ resultado: resultadoSugerido })}>
              Usar resultado sugerido ({resultadoSugerido === "conforme" ? "Conforme" : "Não conforme"})
            </button>
          ) : null}
        </div>
        <div>
          <Campo label="Descrição da análise" tipo="textarea" rows={4} obrigatorio valor={s.texto} onChange={(v) => set({ texto: v })} />
          {textoSugerido && s.texto !== textoSugerido ? (
            <button type="button" className={`${LINK} mt-1.5`} onClick={() => set({ texto: textoSugerido })}>
              Usar texto sugerido
            </button>
          ) : null}
        </div>
      </section>
    </div>
  );
}