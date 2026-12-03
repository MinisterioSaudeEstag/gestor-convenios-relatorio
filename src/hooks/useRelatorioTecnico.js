import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { obterRelatorioTecnico, salvarRelatorioTecnico } from '@/services/api';

export const DADOS_INICIAIS = { planilha: null, equipamentos: [], respostas: {}, concluidas: [] };

export function useRelatorioTecnico(convenioId) {
  const [dados, setDados] = useState(DADOS_INICIAIS);
  const [status, setStatus] = useState('idle'); 
  const sujo = useRef(false);
  const timer = useRef(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['relatorio-tecnico', convenioId],
    queryFn: () => obterRelatorioTecnico(convenioId),
    enabled: !!convenioId,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (data) {
      sujo.current = false;
      setDados({ ...DADOS_INICIAIS, ...data.dados });
    }
  }, [data]);

  const { mutate } = useMutation({
    mutationFn: (d) => salvarRelatorioTecnico(convenioId, d),
    onMutate: () => setStatus('salvando'),
    onSuccess: () => setStatus('salvo'),
    onError: () => setStatus('erro'),
  });

  useEffect(() => {
    if (!sujo.current) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => mutate(dados), 800);
    return () => clearTimeout(timer.current);
  }, [dados, mutate]);

  const atualizar = useCallback((patch) => {
    sujo.current = true;
    setDados((prev) => ({ ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) }));
  }, []);

  const importarPlanilha = useCallback(
    (resultado) =>
      atualizar((prev) => ({
        planilha: { arquivo: resultado.meta.arquivo, importadoEm: new Date().toISOString() },
        equipamentos: resultado.itens.map((novo) => {
          const antigo = prev.equipamentos.find((e) => e.objeto.toLowerCase() === novo.objeto.toLowerCase());
          return antigo
            ? { ...novo, patrimonio: antigo.patrimonio, localizacao: antigo.localizacao, situacao: antigo.situacao, observacao: antigo.observacao }
            : novo;
        }),
      })),
    [atualizar]
  );

  const responder = useCallback(
    (chave, valor) => atualizar((prev) => ({ respostas: { ...prev.respostas, [chave]: valor } })),
    [atualizar]
  );

  const alternarConcluida = useCallback(
    (idx) =>
      atualizar((prev) => ({
        concluidas: prev.concluidas.includes(idx) ? prev.concluidas.filter((i) => i !== idx) : [...prev.concluidas, idx],
      })),
    [atualizar]
  );

  return { dados, status, isLoading, error, atualizar, importarPlanilha, responder, alternarConcluida };
}