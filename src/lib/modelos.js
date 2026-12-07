import { ETAPAS, calcularProgresso, progressoGeral, pendenciasDaEtapa } from "@/lib/modelo";
import { MODELO_TECNICO } from "@/lib/modeloTecnico";

export const MODELO_FISICO_FINANCEIRO = {
  id: "fisico_financeiro",
  rotulo: "Físico/Financeiro",
  param: null,
  etapas: ETAPAS,
  calcularProgresso,
  progressoGeral,
  pendenciasDaEtapa,
};

export const MODELO_TECNICO_FISICO = { ...MODELO_TECNICO, param: "tecnico" };

export const LISTA_MODELOS = [MODELO_FISICO_FINANCEIRO, MODELO_TECNICO_FISICO];

export const modeloDoParametro = (param) =>
  LISTA_MODELOS.find((m) => m.param && m.param === param) || MODELO_FISICO_FINANCEIRO;
