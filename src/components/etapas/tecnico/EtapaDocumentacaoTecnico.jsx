import React from "react";
import { Check } from "lucide-react";
import Campo from "@/components/Campo";
import { secaoTecnico, verificarDocumentacao } from "@/lib/modeloTecnico";

export default function EtapaDocumentacaoTecnico({ convenio, documentos = [], onChangeTecnico }) {
  const s = secaoTecnico(convenio, "documentacao");
  const itens = verificarDocumentacao(documentos, convenio);
  const set = (patch) => onChangeTecnico({ documentacao: { ...s, ...patch } });
  const alternar = (id) =>
    set({ conferidos: s.conferidos.includes(id) ? s.conferidos.filter((x) => x !== id) : [...s.conferidos, id] });

  return (
    <div className="space-y-5">
      <p className="max-w-2xl text-[12px] leading-relaxed text-muted-foreground">
        O sistema compara os documentos anexados ao convênio (painel ao lado) com a lista abaixo. Marque cada item
        depois de conferir o documento.
      </p>
      <ul className="space-y-2">
        {itens.map((d) => (
          <li key={d.id}>
            <button
              type="button"
              onClick={() => alternar(d.id)}
              className="flex w-full items-center gap-3 rounded-[var(--radius)] border border-border bg-card px-3.5 py-2.5 text-left transition-colors hover:border-primary/40"
            >
              <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${d.conferido ? "border-emerald-600 bg-emerald-600 text-white" : "border-border"}`}>
                {d.conferido ? <Check className="h-3 w-3" /> : null}
              </span>
              <span className="flex-1 text-[12.5px]">
                {d.label}
                {!d.obrigatorio ? <span className="ml-1.5 text-[10.5px] text-muted-foreground">(opcional)</span> : null}
              </span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${d.anexado ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                {d.anexado ? "Anexado" : "Não anexado"}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Campo
        label="Documentos pendentes ou observações"
        tipo="textarea"
        rows={3}
        valor={s.observacoes}
        placeholder="Liste documentos ausentes ou incompletos, ou registre: documentação completa e inserida no Transferegov."
        onChange={(v) => set({ observacoes: v })}
      />
    </div>
  );
}