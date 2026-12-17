import React from "react";
import Campo from "@/components/Campo";
import PlanilhaEquipamentos from "@/components/PlanilhaEquipamentos";
import UploadPlanilha from "@/components/relatorio-tecnico/UploadPlanilha";
import { formatarData, formatarMoeda } from "@/lib/modelo";
import {
  CAMPOS_DADOS_TECNICO,
  CAMPOS_DADOS_TECNICO_EXTRA,
  analisarPlanilha,
  gerarIntroTecnica,
  secaoTecnico,
  tecnicoDe,
} from "@/lib/modeloTecnico";
import {
  cabecalhoParaConvenio,
  mesclarPlanilha,
  padFisicoDaPlanilha,
  paraItensDoSistema,
} from "@/utils/planilhaEquipamentos";

const TH = "px-2.5 py-2 text-left font-semibold";

export default function EtapaDadosTecnico({ convenio, onChange, onChangeTecnico }) {
  const dados = tecnicoDe(convenio).dados || {};
  const { itens, resumo } = analisarPlanilha(convenio);
  const executadoDiferente =
    resumo.valorPago > 0 && Number(convenio.valor_executado) !== resumo.valorPago;

  const importar = (r) => {
    const atuais = convenio.planilha || [];
    if (
      atuais.length &&
      !window.confirm(
        "Já existem equipamentos cadastrados. Substituir pelos itens da planilha enviada? Fornecedor, nota fiscal e data de itens com o mesmo nome são mantidos."
      )
    )
      return;
    onChange({
      planilha: mesclarPlanilha(atuais, paraItensDoSistema(r.itens)),
      ...cabecalhoParaConvenio(r.cabecalho, convenio),
    });

    const pad = padFisicoDaPlanilha(r.itens);
    if (Object.keys(pad).length) {
      const s = secaoTecnico(convenio, "pad_fisico");
      const itens = { ...(s.itens || {}) };
      Object.entries(pad).forEach(([chave, dados]) => {
        itens[chave] = { ...(itens[chave] || {}), ...dados };
      });
      onChangeTecnico({ pad_fisico: { ...s, itens } });
    }
  };

  return (
    <div className="space-y-7">
      <section>
        <h3 className="text-[13px] font-semibold">Identificação, valores e vigência</h3>
        <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-muted-foreground">
          Os dados de identificação são compartilhados com o relatório Físico/Financeiro: preencher aqui também
          preenche lá.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {CAMPOS_DADOS_TECNICO.map((campo) => (
            <Campo
              key={campo.key}
              label={campo.label}
              tipo={campo.tipo}
              placeholder={campo.placeholder}
              obrigatorio={campo.obrigatorio}
              valor={convenio[campo.key]}
              onChange={(valor) => onChange({ [campo.key]: valor })}
              className={campo.col === 2 ? "sm:col-span-2" : ""}
              dica={
                campo.key === "valor_executado" && executadoDiferente
                  ? `Soma da planilha: ${formatarMoeda(resumo.valorPago)}`
                  : undefined
              }
            />
          ))}
          {CAMPOS_DADOS_TECNICO_EXTRA.map((campo) => {
            const sugestao = campo.sugerirDaPlanilha ? resumo[campo.sugerirDaPlanilha] : "";
            return (
              <Campo
                key={campo.key}
                label={campo.label}
                tipo={campo.tipo}
                placeholder={campo.placeholder}
                obrigatorio={campo.obrigatorio}
                valor={dados[campo.key]}
                onChange={(valor) => onChangeTecnico({ dados: { ...dados, [campo.key]: valor } })}
                dica={sugestao ? `Sugestão da planilha: ${formatarData(sugestao)} (usada se ficar em branco)` : undefined}
              />
            );
          })}
        </div>
        {executadoDiferente ? (
          <button
            type="button"
            onClick={() => onChange({ valor_executado: resumo.valorPago })}
            className="mt-3 text-[11.5px] font-medium text-primary hover:underline"
          >
            Usar a soma da planilha como valor executado ({formatarMoeda(resumo.valorPago)})
          </button>
        ) : null}
      </section>

      <details className="rounded-[var(--radius)] border border-border bg-muted/30 px-4 py-3">
        <summary className="cursor-pointer text-[11.5px] font-medium text-muted-foreground">
          Prévia do texto de abertura do relatório
        </summary>
        <div className="mt-2 space-y-2 text-[12.5px] leading-relaxed text-muted-foreground">
          {gerarIntroTecnica({ ...convenio, valor_executado: convenio.valor_executado ?? undefined }).split("\n\n").map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </details>

      <section>
        <h3 className="text-[13px] font-semibold">Planilha de equipamentos</h3>
        <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-muted-foreground">
          Anexe a planilha para o sistema reconhecer os itens, ou cadastre manualmente abaixo. É a mesma planilha
          do relatório Físico/Financeiro.
        </p>
        <div className="mt-4 space-y-5">
          <UploadPlanilha
            planilhaAtual={null}
            valorGlobal={convenio.valor_global}
            numeroConvenio={convenio.numero || convenio.numero_convenio}
            onImportar={importar}
          />
          <PlanilhaEquipamentos itens={convenio.planilha || []} onChange={(planilha) => onChange({ planilha })} />
        </div>
      </section>

      {itens.length ? (
        <section>
          <h3 className="text-[13px] font-semibold">Planilha no formato do Técnico Físico</h3>
          <p className="mt-1 text-[12px] text-muted-foreground">Calculada automaticamente a partir dos itens acima.</p>
          <div className="mt-3 overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[640px] text-[11.5px]">
              <thead className="bg-primary/10 text-primary">
                <tr>
                  {["Objeto", "PAD Autorizado", "Adquirido", "Valor Unitário", "Valor Total", "Valor Pago"].map((h) => (
                    <th key={h} className={TH}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {itens.map((i) => (
                  <tr key={i.chave} className="border-t border-border">
                    <td className="px-2.5 py-1.5">{i.item}</td>
                    <td className="num-mono px-2.5 py-1.5">{i.pad_autorizado}</td>
                    <td className={`num-mono px-2.5 py-1.5 ${i.adquirido === 0 ? "font-semibold text-red-700" : ""}`}>{i.adquirido}</td>
                    <td className="num-mono px-2.5 py-1.5">{formatarMoeda(i.valor_unitario)}</td>
                    <td className="num-mono px-2.5 py-1.5">{formatarMoeda(i.valor_total)}</td>
                    <td className={`num-mono px-2.5 py-1.5 ${i.preco === "superior" ? "font-semibold text-red-700" : ""}`}>
                      {formatarMoeda(i.valor_pago)}
                    </td>
                  </tr>
                ))}
                <tr className="border-t border-border bg-muted/40 font-semibold">
                  <td className="px-2.5 py-1.5">TOTAL</td>
                  <td className="num-mono px-2.5 py-1.5">{resumo.autorizado}</td>
                  <td className="num-mono px-2.5 py-1.5">{resumo.adquirido}</td>
                  <td className="px-2.5 py-1.5">—</td>
                  <td className="num-mono px-2.5 py-1.5">{formatarMoeda(resumo.valorTotal)}</td>
                  <td className="num-mono px-2.5 py-1.5">{formatarMoeda(resumo.valorPago)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}