import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, ArrowRight, Check, FileText, Loader2, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import EtapaNavegacao from "@/components/EtapaNavegacao";
import DocumentosPanel from "@/components/DocumentosPanel";
import AnaliseIAPanel from "@/components/AnaliseIAPanel";
import AnaliseIATecnicoPanel from "@/components/AnaliseIATecnicoPanel";
import SeletorModelo from "@/components/SeletorModelo";
import EtapaDados from "@/components/etapas/EtapaDados";
import EtapaQuestionario from "@/components/etapas/EtapaQuestionario";
import EtapaPadFinanceiro from "@/components/etapas/EtapaPadFinanceiro";
import EtapaCronoFisico from "@/components/etapas/EtapaCronoFisico";
import EtapaPadFisico from "@/components/etapas/EtapaPadFisico";
import EtapaConclusao from "@/components/etapas/EtapaConclusao";
import EtapaDadosTecnico from "@/components/etapas/tecnico/EtapaDadosTecnico";
import EtapaQuestionarioTecnico from "@/components/etapas/tecnico/EtapaQuestionarioTecnico";
import EtapaCronoFisicoTecnico from "@/components/etapas/tecnico/EtapaCronoFisicoTecnico";
import EtapaPadFisicoTecnico from "@/components/etapas/tecnico/EtapaPadFisicoTecnico";
import EtapaDocumentacaoTecnico from "@/components/etapas/tecnico/EtapaDocumentacaoTecnico";
import EtapaConclusaoTecnico from "@/components/etapas/tecnico/EtapaConclusaoTecnico";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { QUESTIONARIO_FINANCEIRO, QUESTIONARIO_FISICO, QUESTIONARIO_LICITACAO } from "@/lib/modelo";
import { modeloDoParametro } from "@/lib/modelos";
import { atualizarConvenio, excluirConvenio, listarConvenios, listarDocumentos } from "@/services/api";

export default function ConvenioDetalhe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();

  const M = modeloDoParametro(searchParams.get("modelo"));
  const tecnico = M.id === "tecnico_fisico";
  const sufixo = M.param ? `?modelo=${M.param}` : "";

  const [convenio, setConvenio] = useState(null);
  const [documentos, setDocumentos] = useState([]);
  const [etapa, setEtapa] = useState("dados");
  const [carregando, setCarregando] = useState(true);
  const [naoEncontrado, setNaoEncontrado] = useState(false);
  const [pendencias, setPendencias] = useState(null);
  const [estadoSalvo, setEstadoSalvo] = useState("idle");
  const convenioRef = useRef(null);
  const pendente = useRef({});
  const timer = useRef(null);

  const carregarDocs = async () => {
    try {
      const res = await listarDocumentos(id);
      setDocumentos(Array.isArray(res) ? res : []);
    } catch (e) {
      console.error("Erro ao carregar documentos:", e);
    }
  };

  const salvar = async () => {
    const patch = pendente.current;
    pendente.current = {};
    if (!Object.keys(patch).length) return;
    setEstadoSalvo("salvando");
    try {
      await atualizarConvenio(id, patch);
      setEstadoSalvo("salvo");
      setTimeout(() => setEstadoSalvo("idle"), 1600);
    } catch (e) {
      console.error("Erro ao salvar:", e);
      pendente.current = { ...patch, ...pendente.current }; 
      setEstadoSalvo("erro");
    }
  };

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const lista = await listarConvenios();
        const c = (Array.isArray(lista) ? lista : []).find((item) => String(item.id) === String(id));
        if (!ativo) return;
        if (!c) {
          setNaoEncontrado(true);
          return;
        }
        convenioRef.current = c;
        setConvenio(c);
        await carregarDocs();
      } catch (e) {
        console.error("Erro ao carregar convênio:", e);
      } finally {
        if (ativo) setCarregando(false);
      }
    })();
    return () => {
      ativo = false;
      clearTimeout(timer.current);
      salvar(); 
    };
  }, [id]);

  useEffect(() => {
    if (!convenioRef.current) return;
    const p = M.calcularProgresso(convenioRef.current);
    setEtapa((p.find((x) => x.pct < 100) || p[p.length - 1]).id);
  }, [carregando, M.id]);

  const aplicar = (patch) => {
    const novo = { ...convenioRef.current, ...patch };
    convenioRef.current = novo;
    setConvenio(novo);
    pendente.current = { ...pendente.current, ...patch };
    clearTimeout(timer.current);
    timer.current = setTimeout(salvar, 700);
  };
  const alterar = aplicar;
  const alterarTecnico = (patchT) =>
    aplicar({ tecnico: { ...(convenioRef.current.tecnico || {}), ...patchT } });

  const atualizarResposta = (etapaId, perguntaId, campo, valor) => {
    const atual = convenioRef.current[etapaId] || {};
    alterar({ [etapaId]: { ...atual, [perguntaId]: { ...(atual[perguntaId] || {}), [campo]: valor } } });
  };

  const trocarModelo = async (m) => {
    clearTimeout(timer.current);
    await salvar();
    setSearchParams(m.param ? { modelo: m.param } : {});
  };

  const validar = () => {
    const faltando = M.pendenciasDaEtapa(convenio, etapa);
    if (faltando.length) {
      setPendencias(faltando);
      return false;
    }
    const registro = { validada_em: new Date().toISOString(), por: user?.email || "" };
    if (tecnico) alterarTecnico({ etapas: { ...(convenio.tecnico?.etapas || {}), [etapa]: registro } });
    else alterar({ etapas: { ...(convenio.etapas || {}), [etapa]: registro } });
    return true;
  };

  const avancar = () => {
    if (!validar()) return;
    const indice = M.etapas.findIndex((e) => e.id === etapa);
    if (indice < M.etapas.length - 1) setEtapa(M.etapas[indice + 1].id);
    else navigate(`/convenio/${id}/relatorio${sufixo}`);
  };

  const excluir = async () => {
    if (!window.confirm("Excluir este convênio e todos os seus documentos?")) return;
    try {
      clearTimeout(timer.current);
      pendente.current = {};
      await excluirConvenio(id);
      navigate("/");
    } catch (e) {
      console.error("Erro ao excluir convênio:", e);
    }
  };

  if (carregando) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (naoEncontrado || !convenio) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <p className="text-[14px] font-medium text-foreground">Convênio não encontrado.</p>
        <Link to="/" className="mt-4 inline-block text-[12.5px] text-primary hover:underline">
          Voltar ao painel inicial
        </Link>
      </div>
    );
  }

  const progresso = M.calcularProgresso(convenio);
  const geral = M.progressoGeral(convenio);
  const meta = M.etapas.find((e) => e.id === etapa) || M.etapas[0];
  const infoEtapa = progresso.find((p) => p.id === meta.id);
  const indice = M.etapas.findIndex((e) => e.id === meta.id);
  const etapasValidadas = tecnico ? convenio.tecnico?.etapas || {} : convenio.etapas || {};

  const renderEtapaTecnico = () => {
    const props = { convenio, onChangeTecnico: alterarTecnico };
    switch (meta.id) {
      case "dados":
        return <EtapaDadosTecnico {...props} onChange={alterar} />;
      case "fisico":
        return <EtapaQuestionarioTecnico {...props} etapa="fisico" />;
      case "licitacao":
        return <EtapaQuestionarioTecnico {...props} etapa="licitacao" />;
      case "crono_fisico":
        return <EtapaCronoFisicoTecnico {...props} />;
      case "pad_fisico":
        return <EtapaPadFisicoTecnico {...props} />;
      case "documentacao":
        return <EtapaDocumentacaoTecnico {...props} documentos={documentos} />;
      case "conclusao":
        return <EtapaConclusaoTecnico {...props} />;
      default:
        return null;
    }
  };

  const renderEtapa = () => {
    if (tecnico) return renderEtapaTecnico();
    if (etapa === "dados") return <EtapaDados convenio={convenio} onChange={alterar} />;
    if (etapa === "financeiro")
      return <EtapaQuestionario etapa="financeiro" perguntas={QUESTIONARIO_FINANCEIRO} respostas={convenio.financeiro || {}} onResposta={atualizarResposta} />;
    if (etapa === "fisico")
      return <EtapaQuestionario etapa="fisico" perguntas={QUESTIONARIO_FISICO} respostas={convenio.fisico || {}} onResposta={atualizarResposta} />;
    if (etapa === "licitacao")
      return <EtapaQuestionario etapa="licitacao" perguntas={QUESTIONARIO_LICITACAO} respostas={convenio.licitacao || {}} onResposta={atualizarResposta} />;
    if (etapa === "pad_financeiro") return <EtapaPadFinanceiro convenio={convenio} onChange={alterar} />;
    if (etapa === "crono_fisico") return <EtapaCronoFisico convenio={convenio} onChange={alterar} />;
    if (etapa === "pad_fisico") return <EtapaPadFisico convenio={convenio} onChange={alterar} />;
    if (etapa === "conclusao") return <EtapaConclusao convenio={convenio} onChange={alterar} />;
    return null;
  };

  return (
    <div className="rise space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Convênios
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="num-mono text-[11.5px] tracking-[0.05em] text-muted-foreground">
              {convenio.numero_convenio || convenio.numero}
            </span>
            <span className="rounded-full bg-primary/10 px-2 py-[2px] text-[9.5px] font-semibold uppercase tracking-[0.1em] text-primary">
              {geral}% preenchido
            </span>
          </div>
          <h1 className="mt-1 max-w-2xl truncate text-[21px] font-semibold tracking-[-0.02em] sm:text-[24px]">
            {convenio.convenente || convenio.entidade}
          </h1>
          <p className="mt-1 line-clamp-2 max-w-2xl text-[12.5px] leading-relaxed text-muted-foreground">
            {convenio.objeto || "Objeto não informado."}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="hidden text-[10.5px] text-muted-foreground sm:block">
            {estadoSalvo === "salvando" ? "Salvando…" : estadoSalvo === "salvo" ? "Salvo" : estadoSalvo === "erro" ? "Erro ao salvar" : ""}
          </span>
          <SeletorModelo modeloId={M.id} onChange={trocarModelo} />
          <button
            type="button"
            onClick={excluir}
            title="Excluir convênio"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          <Link
            to={`/convenio/${id}/relatorio${sufixo}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12.5px] font-medium text-primary-foreground transition-colors hover:bg-[#085533]"
          >
            <FileText className="h-3.5 w-3.5" />
            Relatório final
          </Link>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[206px_minmax(0,1fr)]">
        <EtapaNavegacao
          etapas={M.etapas}
          progresso={progresso}
          etapaAtual={meta.id}
          etapasValidadas={etapasValidadas}
          onSelecionar={setEtapa}
        />

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_318px] xl:items-start">
          <div className="min-w-0">
            <div className="rounded-[var(--radius)] border border-border bg-card p-5 sm:p-6">
              <header className="flex items-start justify-between gap-4 border-b border-border pb-4">
                <div>
                  <p className="num-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{meta.romano}</p>
                  <h2 className="mt-1 text-[16px] font-semibold tracking-tight">{meta.titulo}</h2>
                </div>
                <span className="num-mono shrink-0 rounded-full border border-border px-2.5 py-1 text-[10.5px] text-muted-foreground">
                  {infoEtapa?.pct ?? 0}%
                </span>
              </header>

              <div className="mt-5">{renderEtapa()}</div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={indice === 0}
                onClick={() => setEtapa(M.etapas[indice - 1].id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Anterior
              </button>

              <button
                type="button"
                onClick={avancar}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 text-[12.5px] font-medium text-primary-foreground transition-colors hover:bg-[#085533]"
              >
                {indice === M.etapas.length - 1 ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Validar e gerar relatório
                  </>
                ) : (
                  <>
                    Validar e avançar
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>

          <aside className="space-y-4">
            {tecnico ? (
              <AnaliseIATecnicoPanel
                convenio={convenio}
                etapa={meta.id}
                documentos={documentos}
                onAplicar={(top, tec) => aplicar({ ...top, tecnico: tec })}
              />
            ) : (
              <AnaliseIAPanel convenio={convenio} etapa={etapa} documentos={documentos} onAplicarPatch={alterar} />
            )}
            <DocumentosPanel convenioId={id} documentos={documentos} onAtualizar={carregarDocs} />
          </aside>
        </div>
      </div>

      <Dialog open={Boolean(pendencias)} onOpenChange={(open) => !open && setPendencias(null)}>
        <DialogContent className="max-w-md">
          <DialogTitle className="flex items-center gap-2 text-[15px] font-semibold">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            Etapa incompleta
          </DialogTitle>
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">
            Para avançar, conclua os itens abaixo nesta etapa:
          </p>
          <ul className="mt-3 max-h-[240px] space-y-1 overflow-y-auto rounded-lg border border-border bg-muted/40 px-3 py-2">
            {(pendencias || []).map((p) => (
              <li key={p} className="text-[12px] text-foreground/80">
                · {p}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={() => setPendencias(null)}
              className="rounded-full bg-primary px-4 py-2 text-[12.5px] font-medium text-primary-foreground transition-colors hover:bg-[#085533]"
            >
              Entendi
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}