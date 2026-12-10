const PERGUNTA = (tipo) =>
  `Cada pergunta deve ser um objeto {"resposta":"sim"|"nao"|"na","texto":"..."}. Use "na" (não se aplica) quando a pergunta não couber ao convênio. ` +
  `Preencha "texto" quando a resposta for "nao" ou quando houver informação concreta nos documentos (datas, números, nomes); caso contrário deixe "texto" vazio. ` +
  `Responda apenas as perguntas que os documentos permitem responder, e omita as demais. (${tipo})`;

export const ESPECIFICACAO_TECNICO = {
  dados: {
    titulo: 'Aba Dados',
    chaves: [
      'numero', 'processo_sei', 'entidade', 'cnpj', 'municipio', 'objeto', 'valor_global',
      'valor_concedente', 'valor_contrapartida', 'valor_executado', 'vigencia_inicio', 'vigencia_fim',
      'responsavel', 'execucao_inicio', 'execucao_fim', 'parecer_merito',
    ],
    instrucoes:
      'Em "equipamentos", liste cada item do Plano de Aplicação Detalhado e das notas fiscais, como objetos com as chaves: ' +
      'item, quantidade_aprovada, valor_unitario_aprovado, quantidade_adquirida, valor_unitario_adquirido, fornecedor, nota_fiscal, data_nf (YYYY-MM-DD). ' +
      '"execucao_inicio" e "execucao_fim" são a data da primeira nota fiscal e a da última entrega. "parecer_merito" é o número SEI do Parecer Técnico de Mérito.',
  },
  fisico: {
    titulo: 'Questionário Físico',
    chaves: ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7'],
    instrucoes:
      PERGUNTA('questionário físico') +
      ' Perguntas: F1 etapas executadas conforme quantidade e períodos do Plano de Trabalho; ' +
      'F2 (apenas "texto", sem "resposta") objeto executado conforme a meta e a etapa previstas, citando período previsto e período de execução; ' +
      'F3 objeto executado na mesma localidade e endereço do Plano de Trabalho; F4 a fornecedora é a mesma que celebrou o contrato; ' +
      'F5 aprovação das instâncias legais (em aquisição de equipamentos, em regra "na"); F6 identificação/publicidade nos bens; ' +
      'F7 documentos e locais à disposição do concedente e órgãos de controle.',
  },
  crono_fisico: {
    titulo: 'Crono Físico',
    chaves: ['percentual_execucao', 'texto'],
    instrucoes:
      '"percentual_execucao" é um número de 0 a 100 (equipamentos adquiridos ÷ autorizados × 100). ' +
      '"texto" segue o modelo: "A execução física foi de XX,XX% com a aquisição de ... equipamentos previstos com preço inferior/superior/igual ao presente no plano de trabalho, conforme Planilha de Equipamentos em Anexo na Aba Dados deste Relatório."',
  },
  pad_fisico: {
    titulo: 'PAD Físico',
    chaves: ['resultado', 'texto'],
    instrucoes:
      '"resultado" deve ser "conforme" ou "nao_conforme". "texto" descreve a análise; se conforme, registre que não foram identificadas inconformidades na execução do item, com análise baseada na planilha de equipamentos.',
  },
  licitacao: {
    titulo: 'Processos de Licitação',
    chaves: ['L1', 'L2', 'L3', 'L4', 'L5'],
    instrucoes:
      PERGUNTA('licitação') +
      ' Perguntas: L1 prazo de execução compatível com o edital e o contrato (cite vigência, datas das NFs e dos contratos); ' +
      'L2 prazo do certame obedecido; L3 declaração expressa de atendimento às disposições legais (cite parecer jurídico, homologação, publicação no DOU e declarações, com datas); ' +
      'L4 preços compatíveis com os de referência; L5 enquadramento entre o objeto conveniado e o licitado (cite o Parecer Técnico de Mérito e a declaração de conformidade).',
  },
  documentacao: {
    titulo: 'Documentação',
    chaves: ['conferidos', 'observacoes'],
    instrucoes:
      '"conferidos" é uma lista com os ids dos documentos que você identificou nos arquivos enviados. Ids possíveis: ' +
      'plano_trabalho, edital, contrato, nota_fiscal, parecer_juridico, parecer_merito, relatorio_fotografico, comprovantes_pagamento. ' +
      '"observacoes" lista documentos ausentes ou incompletos.',
  },
  conclusao: {
    titulo: 'Conclusão',
    chaves: ['execucao_fisica', 'execucao_financeira', 'constatacoes', 'recomendacoes'],
    instrucoes:
      '"execucao_fisica" e "execucao_financeira" são números de 0 a 100. "constatacoes": registre irregularidades na especificação, quantidade ou preço dos equipamentos, ' +
      'ou que não foram identificadas irregularidades. "recomendacoes": uma por constatação.',
  },
};