import React, { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { UploadCloud, FileSpreadsheet, AlertTriangle, XCircle, Info, CheckCircle2, Loader2, Download } from "lucide-react";
import { lerPlanilhaEquipamentos, brl, pct } from "@/utils/planilhaEquipamentos";

const ROTULOS_CABECALHO = {
  numero: "Nº do convênio",
  entidade: "Convenente",
  cnpj: "CNPJ",
  vigencia_fim: "Fim da vigência",
  valor_global: "Valor global",
  responsavel: "Responsável",
};

const mostrarCabecalho = (k, v) => {
  if (k === "valor_global") return brl(v);
  if (k === "vigencia_fim") return String(v).split("-").reverse().join("/");
  return String(v);
};

const semEspaco = (s) => String(s || "").replace(/\s+/g, "").toLowerCase();

const ESTILO_ALERTA = {
  erro: "border-red-200 bg-red-50 text-red-700",
  aviso: "border-amber-200 bg-amber-50 text-amber-800",
  info: "border-sky-200 bg-sky-50 text-sky-800",
};

export default function UploadPlanilha({ planilhaAtual, valorGlobal, numeroConvenio, onImportar }) {
  const inputRef = useRef(null);
  const [arrastando, setArrastando] = useState(false);
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState("");
  const [previa, setPrevia] = useState(null);

  async function processar(file) {
    if (!file) return;
    setErro("");
    setPrevia(null);
    setLendo(true);
    try {
      const r = await lerPlanilhaEquipamentos(file);
      const extra = [];
      if (r.resumo && valorGlobal != null && Math.abs(r.resumo.valorTotal - Number(valorGlobal)) > 0.01) {
        extra.push({
          nivel: "aviso",
          mensagem: `Valor total da planilha (${brl(r.resumo.valorTotal)}) difere do valor global do convênio (${brl(Number(valorGlobal))}).`,
        });
      }
      if (r.cabecalho?.numero && numeroConvenio && semEspaco(r.cabecalho.numero) !== semEspaco(numeroConvenio)) {
        extra.push({
          nivel: "aviso",
          mensagem: `O número do convênio na planilha (${r.cabecalho.numero}) é diferente do cadastrado (${numeroConvenio}). Confira se é o arquivo certo.`,
        });
      }
      setPrevia({ ...r, alertas: [...r.alertas, ...extra] });
    } catch (e) {
      setErro(e.message || "Falha ao ler a planilha.");
    } finally {
      setLendo(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function confirmar() {
    onImportar(previa);
    setPrevia(null);
  }

  const cabecalho = previa?.cabecalho ? Object.entries(previa.cabecalho) : [];

  return (
    <div className="space-y-4">
      {planilhaAtual && !previa && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Planilha importada: <strong>{planilhaAtual.arquivo}</strong> em{" "}
            {new Date(planilhaAtual.importadoEm).toLocaleString("pt-BR")}. Envie outra para substituir.
          </span>
        </div>
      )}

      <div
        onDragOver={(e) => { e.preventDefault(); setArrastando(true); }}
        onDragLeave={() => setArrastando(false)}
        onDrop={(e) => { e.preventDefault(); setArrastando(false); processar(e.dataTransfer.files?.[0]); }}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
          arrastando ? "border-primary bg-primary/5" : "border-border bg-background hover:border-primary/60"
        }`}
      >
        {lendo ? <Loader2 className="h-7 w-7 animate-spin text-primary" /> : <UploadCloud className="h-7 w-7 text-primary" />}
        <p className="text-sm font-medium text-foreground">{lendo ? "Lendo planilha..." : "Anexe a Planilha de Equipamentos"}</p>
        <p className="text-xs text-muted-foreground">Arraste o arquivo ou clique para escolher (.xlsx, .xls ou .csv, até 5 MB)</p>
        <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => processar(e.target.files?.[0])} />
      </div>

      <a
        href="/modelo_planilha_equipamentos.xlsx"
        download="Anexo_I_Planilha_de_Equipamentos.xlsx"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
      >
        <Download className="h-3.5 w-3.5" /> Baixar planilha-modelo (Anexo I)
      </a>

      {erro && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">{erro}</div>}

      {previa && (
        <div className="space-y-3 rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <FileSpreadsheet className="h-4 w-4 text-primary" />
            {previa.meta.arquivo}
            {previa.meta.aba && <span className="text-xs font-normal text-muted-foreground">· aba “{previa.meta.aba}”</span>}
          </div>

          {previa.alertas.length > 0 && (
            <ul className="space-y-1.5">
              {previa.alertas.map((a, i) => (
                <li key={i} className={`flex items-start gap-2 rounded-md border px-2.5 py-1.5 text-xs ${ESTILO_ALERTA[a.nivel] || ESTILO_ALERTA.aviso}`}>
                  {a.nivel === "erro" ? (
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  ) : a.nivel === "info" ? (
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  )}
                  {a.mensagem}
                </li>
              ))}
            </ul>
          )}

          {cabecalho.length > 0 && (
            <div className="rounded-md border border-border bg-muted/30 px-3 py-2">
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                Dados do cabeçalho reconhecidos (só preenchem campos vazios do convênio)
              </p>
              <dl className="mt-1.5 grid gap-x-4 gap-y-0.5 text-xs sm:grid-cols-2">
                {cabecalho.map(([k, v]) => (
                  <div key={k} className="flex gap-1.5">
                    <dt className="text-muted-foreground">{ROTULOS_CABECALHO[k] || k}:</dt>
                    <dd className="truncate font-medium">{mostrarCabecalho(k, v)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {previa.resumo && (
            <>
              <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                {[
                  ["Itens", previa.resumo.qtdItens],
                  ["Autorizado / Adquirido", `${previa.resumo.autorizado} / ${previa.resumo.adquirido}`],
                  ["Valor total", brl(previa.resumo.valorTotal)],
                  ["Execução física (qtd.)", pct(previa.resumo.pctFisicoQtd)],
                ].map(([t, v]) => (
                  <div key={t} className="rounded-lg border border-border bg-muted/40 p-2.5">
                    <div className="text-muted-foreground">{t}</div>
                    <div className="mt-0.5 text-sm font-semibold text-foreground">{v}</div>
                  </div>
                ))}
              </div>

              <div className="max-h-64 overflow-auto rounded-lg border border-border">
                <table className="w-full min-w-[560px] text-xs">
                  <thead className="sticky top-0 bg-primary/10 text-primary">
                    <tr>
                      {["Objeto", "PAD Autorizado", "Adquirido", "Valor Unitário", "Valor Total", "Valor Pago"].map((h) => (
                        <th key={h} className="px-2.5 py-2 text-left font-semibold">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previa.itens.map((it, i) => (
                      <tr key={i} className="border-t border-border">
                        <td className="px-2.5 py-1.5">{it.objeto}</td>
                        <td className="px-2.5 py-1.5">{it.autorizado}</td>
                        <td className={`px-2.5 py-1.5 ${it.adquirido === 0 ? "font-semibold text-red-700" : ""}`}>{it.adquirido}</td>
                        <td className="px-2.5 py-1.5">{brl(it.unitario)}</td>
                        <td className="px-2.5 py-1.5">{brl(it.total)}</td>
                        <td className="px-2.5 py-1.5">{brl(it.pago)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPrevia(null)}>
              Cancelar
            </Button>
            <Button disabled={!previa.ok} onClick={confirmar} className="bg-primary text-primary-foreground hover:bg-[#085533]">
              Confirmar importação
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}