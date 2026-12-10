import React, { useEffect, useMemo, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { analisarConvenio, atualizarSugestao, listarSugestoes } from "@/services/api";
import { chaveIA, combinarAplicacoes, montarCampos } from "@/lib/iaTecnico";

const ROTULO_CONFIANCA = { alta: "Confiança alta", media: "Confiança média", baixa: "Confiança baixa" };
const COR_CONFIANCA = {
  alta: "bg-emerald-50 text-emerald-700",
  media: "bg-amber-50 text-amber-700",
  baixa: "bg-red-50 text-red-700",
};

const lerDados = (linha) => {
  if (!linha) return null;
  if (typeof linha.dados === "string") {
    try {
      return JSON.parse(linha.dados);
    } catch {
      return null;
    }
  }
  return linha.dados || null;
};

export default function AnaliseIATecnicoPanel({ convenio, etapa, documentos = [], onAplicar }) {
  const [linha, setLinha] = useState(null);
  const [analisando, setAnalisando] = useState(false);
  const [erro, setErro] = useState("");
  const [docsSel, setDocsSel] = useState([]);
  const [marcados, setMarcados] = useState({});

  useEffect(() => {
    let ativo = true;
    setLinha(null);
    setErro("");
    (async () => {
      try {
        const lista = await listarSugestoes(convenio.id, chaveIA(etapa));
        if (ativo && Array.isArray(lista) && lista.length) setLinha(lista[0]);
      } catch (e) {
        console.error("Erro ao carregar sugestões:", e);
      }
    })();
    return () => {
      ativo = false;
    };
  }, [convenio.id, etapa]);

  const dados = useMemo(() => lerDados(linha), [linha]);
  const campos = useMemo(() => (dados ? montarCampos(etapa, dados, convenio) : []), [dados, etapa, convenio]);

  useEffect(() => {
    setMarcados(Object.fromEntries(campos.map((c) => [c.id, true])));

  }, [linha]);

  const analisar = async () => {
    setAnalisando(true);
    setErro("");
    try {
      const nova = await analisarConvenio(convenio.id, { etapa: chaveIA(etapa), documentosIds: docsSel, camposEtapa: [] });
      setLinha(nova);
    } catch (e) {
      setErro(e.message || "Falha ao analisar com a IA.");
    } finally {
      setAnalisando(false);
    }
  };

  const encerrar = async (status) => {
    try {
      await atualizarSugestao(linha.id, status);
    } catch (e) {
      console.error("Erro ao atualizar sugestão:", e);
    }
    setLinha(null);
  };

  const aplicar = async () => {
    const selecionados = campos.filter((c) => marcados[c.id]);
    if (!selecionados.length) return;
    const { top, tecnico } = combinarAplicacoes(selecionados, convenio);
    onAplicar(top, tecnico);
    await encerrar("aplicada");
  };

  const alternarDoc = (id) => setDocsSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const qtdMarcados = campos.filter((c) => marcados[c.id]).length;

  return (
    <section className="rounded-[var(--radius)] border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-primary" />
        <h3 className="text-[13px] font-semibold">Sugestão por IA</h3>
      </div>
      <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
        A IA lê os documentos anexados e sugere o preenchimento desta etapa. Nada é aplicado sem a sua revisão.
      </p>

      {documentos.length ? (
        <details className="mt-3">
          <summary className="cursor-pointer text-[11.5px] font-medium text-muted-foreground">
            Documentos considerados ({docsSel.length || "todos"})
          </summary>
          <ul className="mt-2 max-h-36 space-y-1 overflow-y-auto">
            {documentos.map((d) => (
              <li key={d.id}>
                <label className="flex cursor-pointer items-center gap-2 text-[11.5px]">
                  <input type="checkbox" checked={docsSel.includes(d.id)} onChange={() => alternarDoc(d.id)} />
                  <span className="truncate">{d.nome}</span>
                </label>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-[10.5px] text-muted-foreground">Sem seleção, todos os documentos são usados.</p>
        </details>
      ) : (
        <p className="mt-3 rounded-md border border-amber-200 bg-amber-50/70 px-2.5 py-2 text-[11px] text-amber-800">
          Nenhum documento anexado: a IA usará só os dados do convênio.
        </p>
      )}

      <button
        type="button"
        onClick={analisar}
        disabled={analisando}
        className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12.5px] font-medium text-primary-foreground transition-colors hover:bg-[#085533] disabled:opacity-60"
      >
        {analisando ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
        {analisando ? "Analisando… pode levar até 1 minuto" : linha ? "Analisar novamente" : "Analisar esta etapa"}
      </button>

      {erro ? <p className="mt-2 rounded-md border border-red-200 bg-red-50 px-2.5 py-2 text-[11.5px] text-red-700">{erro}</p> : null}

      {dados ? (
        <div className="mt-4 space-y-3 border-t border-border pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${COR_CONFIANCA[dados.confianca] || COR_CONFIANCA.media}`}>
              {ROTULO_CONFIANCA[dados.confianca] || ROTULO_CONFIANCA.media}
            </span>
          </div>
          {dados.resumo ? <p className="text-[11.5px] leading-relaxed text-muted-foreground">{dados.resumo}</p> : null}

          {Array.isArray(dados.lacunas) && dados.lacunas.length ? (
            <div className="rounded-md border border-amber-200 bg-amber-50/70 px-2.5 py-2">
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-amber-800">Não encontrado nos documentos</p>
              <ul className="mt-1 space-y-0.5 text-[11px] text-amber-800">
                {dados.lacunas.slice(0, 8).map((l, i) => (
                  <li key={i}>· {String(l)}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {campos.length ? (
            <>
              <ul className="max-h-[360px] space-y-2 overflow-y-auto">
                {campos.map((c) => (
                  <li key={c.id} className="rounded-md border border-border bg-muted/30 p-2.5">
                    <label className="flex cursor-pointer items-start gap-2">
                      <input
                        type="checkbox"
                        className="mt-0.5"
                        checked={Boolean(marcados[c.id])}
                        onChange={() => setMarcados((m) => ({ ...m, [c.id]: !m[c.id] }))}
                      />
                      <span className="min-w-0 text-[11.5px]">
                        <span className="block font-medium">{c.rotulo}</span>
                        <span className="mt-1 block text-muted-foreground">Atual: {c.atual}</span>
                        <span className="mt-0.5 block whitespace-pre-line text-foreground">Sugerido: {c.sugerido}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={aplicar}
                  disabled={!qtdMarcados}
                  className="flex-1 rounded-full bg-primary px-3 py-2 text-[12px] font-medium text-primary-foreground transition-colors hover:bg-[#085533] disabled:opacity-50"
                >
                  Aplicar selecionados ({qtdMarcados})
                </button>
                <button
                  type="button"
                  onClick={() => encerrar("descartada")}
                  className="rounded-full border border-border px-3 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  Descartar
                </button>
              </div>
            </>
          ) : (
            <p className="text-[11.5px] text-muted-foreground">A IA não encontrou informações aplicáveis a esta etapa.</p>
          )}
        </div>
      ) : null}
    </section>
  );
}