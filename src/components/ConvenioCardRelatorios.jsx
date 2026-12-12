import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { formatarMoeda } from "@/lib/modelo";

export default function ConvenioCardRelatorios({ convenio, modelos }) {
  const numero = convenio.numero_convenio || convenio.numero;
  const entidade = convenio.convenente || convenio.entidade;
  const rota = (m) => `/convenio/${convenio.id}${m.param ? `?modelo=${m.param}` : ""}`;

  return (
    <article className="rounded-[var(--radius)] border border-border bg-card p-4 transition-colors hover:border-primary/30 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="num-mono text-[11.5px] tracking-[0.05em] text-muted-foreground">{numero || "Sem número"}</p>
          <h3 className="mt-0.5 truncate text-[15px] font-semibold tracking-tight">{entidade || "Entidade não informada"}</h3>
          <p className="mt-1 line-clamp-2 max-w-2xl text-[12.5px] leading-relaxed text-muted-foreground">
            {convenio.objeto || "Objeto não informado."}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Valor global</p>
          <p className="num-mono mt-0.5 text-[14px] font-semibold">{formatarMoeda(convenio.valor_global)}</p>
          {convenio.municipio ? <p className="mt-0.5 text-[11px] text-muted-foreground">{convenio.municipio}</p> : null}
        </div>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {modelos.map((m) => (
          <Link
            key={m.id}
            to={rota(m)}
            className="group rounded-lg border border-border bg-muted/30 px-3.5 py-3 transition-colors hover:border-primary/40 hover:bg-primary/5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium">{m.rotulo}</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
                {m.geral >= 100 ? "Concluído" : m.geral > 0 ? "Continuar" : "Iniciar"}
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min(m.geral, 100)}%` }} />
            </div>
            <p className="num-mono mt-1.5 text-[10.5px] text-muted-foreground">
              {m.geral}% preenchido · {m.etapasOk}/{m.totalEtapas} etapas
            </p>
          </Link>
        ))}
      </div>
    </article>
  );
}