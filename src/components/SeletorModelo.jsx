import React from "react";
import { LISTA_MODELOS } from "@/lib/modelos";

export default function SeletorModelo({ modeloId, onChange }) {
  return (
    <div role="tablist" aria-label="Modelo de relatório" className="inline-flex rounded-full border border-border bg-card p-0.5">
      {LISTA_MODELOS.map((m) => {
        const ativo = m.id === modeloId;
        return (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={ativo}
            onClick={() => !ativo && onChange(m)}
            className={`rounded-full px-3.5 py-1.5 text-[11.5px] font-medium transition-colors ${
              ativo ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {m.rotulo}
          </button>
        );
      })}
    </div>
  );
}
