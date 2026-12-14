import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Plus, Search, SlidersHorizontal } from "lucide-react";
import ConvenioCardRelatorios from "@/components/ConvenioCardRelatorios";
import NovoConvenioDialog from "@/components/NovoConvenioDialog";
import { listarConvenios } from "@/services/api";
import { formatarMoeda } from "@/lib/modelo";
import { LISTA_MODELOS } from "@/lib/modelos";

const FILTROS_SITUACAO = [
  { value: "todos", label: "Todos" },
  { value: "analise", label: "Em análise" },
  { value: "concluidos", label: "Concluídos" },
];

const FILTROS_RELATORIO = [
  { value: "todos", label: "Todos os relatórios" },
  ...LISTA_MODELOS.map((m) => ({ value: m.id, label: m.rotulo })),
];

const CURTO = { fisico_financeiro: "Fís./Fin.", tecnico_fisico: "Téc. Fís." };

const Grupo = ({ opcoes, valor, onChange, icone = false }) => (
  <div className="flex flex-wrap items-center gap-1 self-start rounded-full border border-border bg-card p-1">
    {icone ? <SlidersHorizontal className="ml-2 mr-1 h-3.5 w-3.5 text-muted-foreground" /> : null}
    {opcoes.map((o) => (
      <button
        key={o.value}
        type="button"
        onClick={() => onChange(o.value)}
        className={`rounded-full px-3 py-1.5 text-[12px] transition-colors ${
          valor === o.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
        }`}
      >
        {o.label}
      </button>
    ))}
  </div>
);

export default function Home() {
  const navigate = useNavigate();
  const [convenios, setConvenios] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");
  const [situacao, setSituacao] = useState("todos");
  const [relatorio, setRelatorio] = useState("todos");
  const [novoAberto, setNovoAberto] = useState(false);

  const carregarDados = async () => {
    try {
      setCarregando(true);
      const dados = await listarConvenios();
      setConvenios(Array.isArray(dados) ? dados : []);
    } catch (e) {
      console.error("Erro ao carregar convênios do NeonDB:", e);
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const resumos = useMemo(
    () =>
      convenios.map((convenio) => ({
        convenio,
        modelos: LISTA_MODELOS.map((m) => {
          const etapas = m.calcularProgresso(convenio);
          const soma = etapas.reduce((acc, e) => acc + e.pct, 0);
          return {
            id: m.id,
            rotulo: m.rotulo,
            param: m.param,
            geral: etapas.length ? Math.round(soma / etapas.length) : 0,
            etapasOk: etapas.filter((e) => e.pct >= 100).length,
            totalEtapas: m.etapas.length,
          };
        }),
      })),
    [convenios]
  );

  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return resumos.filter(({ convenio: c, modelos }) => {
      const bateBusca =
        !termo ||
        [c.numero_convenio, c.numero, c.convenente, c.entidade, c.objeto, c.municipio]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(termo));

      const considerados = relatorio === "todos" ? modelos : modelos.filter((m) => m.id === relatorio);
      const bateSituacao =
        situacao === "todos" ||
        (situacao === "concluidos" && considerados.every((m) => m.geral >= 100)) ||
        (situacao === "analise" && considerados.some((m) => m.geral < 100));
      return bateBusca && bateSituacao;
    });
  }, [resumos, busca, situacao, relatorio]);

  const stats = useMemo(() => {
    const emAnalise = resumos.filter((r) => r.modelos.some((m) => m.geral < 100)).length;
    const valorTotal = convenios.reduce((acc, c) => acc + (Number(c.valor_global) || 0), 0);

    const porModelo = LISTA_MODELOS.map((m) => {
      const itens = resumos.map((r) => r.modelos.find((x) => x.id === m.id));
      return {
        id: m.id,
        analise: itens.filter((x) => x.geral < 100).length,
        ok: itens.reduce((acc, x) => acc + x.etapasOk, 0),
        total: itens.length * m.etapas.length,
      };
    });
    const okTotal = porModelo.reduce((a, m) => a + m.ok, 0);
    const totalGeral = porModelo.reduce((a, m) => a + m.total, 0);

    return [
      { label: "Convênios no painel", value: convenios.length },
      {
        label: "Em análise",
        value: emAnalise,
        detalhe: porModelo.map((m) => `${CURTO[m.id]} ${m.analise}`).join(" · "),
      },
      {
        label: "Etapas concluídas",
        value: `${okTotal}/${totalGeral}`,
        detalhe: porModelo.map((m) => `${CURTO[m.id]} ${m.ok}/${m.total}`).join(" · "),
      },
      { label: "Valor global", value: formatarMoeda(valorTotal) },
    ];
  }, [resumos, convenios]);

  const abrirNovo = (id) => {
    const modelo = LISTA_MODELOS.find((m) => m.id === relatorio);
    carregarDados();
    navigate(`/convenio/${id}${modelo?.param ? `?modelo=${modelo.param}` : ""}`);
  };

  return (
    <div className="rise space-y-8">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="mt-2 text-[26px] font-semibold leading-[1.15] tracking-[-0.02em] sm:text-[32px]">
            Relatório de Acompanhamento
            <span className="block text-primary">Físico / Financeiro e Técnico Físico</span>
          </h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted-foreground">
            Sistema feito para auxiliar a construção de relatórios físicos financeiros e técnicos físicos
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNovoAberto(true)}
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-[13px] font-medium text-primary-foreground shadow-sm transition-all hover:-translate-y-px hover:bg-[#085533] active:translate-y-0"
        >
          <Plus className="h-4 w-4" strokeWidth={2.2} />
          Novo convênio
        </button>
      </header>

      <section className="grid grid-cols-2 divide-border overflow-hidden rounded-[var(--radius)] border border-border bg-card sm:grid-cols-4 sm:divide-x">
        {stats.map((s) => (
          <div key={s.label} className="px-5 py-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{s.label}</p>
            <p className="num-mono mt-1.5 text-[19px] font-semibold tracking-tight">{s.value}</p>
            {s.detalhe ? <p className="mt-1 text-[10.5px] text-muted-foreground">{s.detalhe}</p> : null}
          </div>
        ))}
      </section>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-[320px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nº, entidade ou objeto"
            className="h-10 w-full rounded-full border border-border bg-card pl-10 pr-4 text-[13px] outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary/40 focus:ring-4 focus:ring-primary/10"
          />
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <Grupo opcoes={FILTROS_RELATORIO} valor={relatorio} onChange={setRelatorio} />
          <Grupo opcoes={FILTROS_SITUACAO} valor={situacao} onChange={setSituacao} icone />
        </div>
      </div>

      <section className="space-y-3">
        {carregando ? (
          <div className="flex items-center justify-center rounded-[var(--radius)] border border-border bg-card py-20">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : lista.length ? (
          lista.map(({ convenio, modelos }) => (
            <ConvenioCardRelatorios key={convenio.id} convenio={convenio} modelos={modelos} />
          ))
        ) : (
          <div className="rounded-[var(--radius)] border border-dashed border-border bg-card/60 px-6 py-16 text-center">
            <p className="text-[14px] font-medium">
              {convenios.length ? "Nenhum convênio encontrado" : "Nenhum convênio cadastrado"}
            </p>
            <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed text-muted-foreground">
              {convenios.length
                ? "Ajuste a busca ou os filtros para localizar o instrumento."
                : "Cadastre o primeiro convênio para iniciar os relatórios: Físico/Financeiro (8 etapas) e Técnico Físico (7 etapas)."}
            </p>
            {!convenios.length ? (
              <button
                type="button"
                onClick={() => setNovoAberto(true)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12.5px] font-medium text-primary-foreground transition-colors hover:bg-[#085533]"
              >
                <Plus className="h-3.5 w-3.5" />
                Novo convênio
              </button>
            ) : null}
          </div>
        )}
      </section>

      <NovoConvenioDialog open={novoAberto} onOpenChange={setNovoAberto} onCriado={abrirNovo} />
    </div>
  );
}