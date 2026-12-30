import { useCallback, useEffect, useState } from 'react';
import { listarCategorias } from '../services/categoriasService';
import { obterResumoDashboard } from '../services/dashboardService';
import { extractApiErrorMessage } from '../services/http/apiClient';
import {
  atualizarMovimentacao as atualizarMovimentacaoApi,
  criarMovimentacao as criarMovimentacaoApi,
  excluirMovimentacao as excluirMovimentacaoApi,
  listarMovimentacoes,
} from '../services/movimentacoesService';
import { getCurrentYearMonth, monthToDateRange, resolveEffectiveDateRange } from '../utils/dateRanges';

function createInitialFilters() {
  const mesAno = getCurrentYearMonth();
  const range = monthToDateRange(mesAno);
  return {
    modoPeriodo: 'MES',
    mesAno,
    dataInicio: range.dataInicio,
    dataFim: range.dataFim,
    tipo: '',
    categoriaId: '',
  };
}

const INITIAL_PAGE = {
  content: [],
  totalElements: 0,
  number: 0,
  size: 10,
};

function isCancelError(error) {
  return (
    error?.code === 'ERR_CANCELED' ||
    error?.name === 'CanceledError' ||
    error?.name === 'AbortError'
  );
}

function buildMutationError(error, fallbackMessage) {
  return {
    message: extractApiErrorMessage(error, fallbackMessage) || fallbackMessage,
    fieldErrors: error?.response?.data?.errors ?? {},
    status: error?.response?.status ?? null,
  };
}

export function useSmartCashDashboard() {
  const [filters, setFilters] = useState(createInitialFilters);
  const [pagination, setPagination] = useState({
    page: 0,
    size: 10,
    sort: 'dataMovimentacao,desc',
  });
  const [categorias, setCategorias] = useState([]);
  const [movimentacoesPage, setMovimentacoesPage] = useState(INITIAL_PAGE);
  const [resumo, setResumo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [filterValidationError, setFilterValidationError] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategorias() {
      try {
        const data = await listarCategorias(null, { signal: controller.signal });
        setCategorias(data);
      } catch (err) {
        if (!isCancelError(err)) {
          setError(extractApiErrorMessage(err, 'Não foi possível carregar as categorias.'));
        }
      }
    }

    loadCategorias();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const resolvedRange = resolveEffectiveDateRange(filters);
    if (resolvedRange.error) {
      setFilterValidationError(resolvedRange.error);
      return undefined;
    }

    setFilterValidationError(null);
    const controller = new AbortController();

    async function loadDashboardData() {
      setLoading(true);
      setError(null);

      try {
        const [pageData, resumoData] = await Promise.all([
          listarMovimentacoes(
            {
              dataInicio: resolvedRange.dataInicio,
              dataFim: resolvedRange.dataFim,
              tipo: filters.tipo,
              categoriaId: filters.categoriaId,
              page: pagination.page,
              size: pagination.size,
              sort: pagination.sort,
            },
            { signal: controller.signal }
          ),
          obterResumoDashboard(
            {
              dataInicio: resolvedRange.dataInicio,
              dataFim: resolvedRange.dataFim,
            },
            { signal: controller.signal }
          ),
        ]);

        setMovimentacoesPage(pageData ?? INITIAL_PAGE);
        setResumo(resumoData ?? null);
      } catch (err) {
        if (!isCancelError(err)) {
          setError(extractApiErrorMessage(err, 'Erro ao carregar dados do dashboard.'));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDashboardData();
    return () => controller.abort();
  }, [filters, pagination, refreshToken]);

  const updateFilter = useCallback((field, value) => {
    setFilters((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'modoPeriodo' && value === 'INTERVALO' && (!prev.dataInicio || !prev.dataFim)) {
        const range = monthToDateRange(prev.mesAno);
        next.dataInicio = range.dataInicio;
        next.dataFim = range.dataFim;
      }
      if (field === 'tipo') {
        next.categoriaId = '';
      }
      return next;
    });
    setPagination((prev) => ({ ...prev, page: 0 }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(createInitialFilters());
    setPagination((prev) => ({ ...prev, page: 0 }));
    setFilterValidationError(null);
  }, []);

  const updatePagination = useCallback((nextPagination) => {
    setPagination((prev) => ({ ...prev, ...nextPagination }));
  }, []);

  const triggerRefresh = useCallback(() => {
    setRefreshToken((prev) => prev + 1);
  }, []);

  const criarMovimentacao = useCallback(async (payload) => {
    setSubmitting(true);
    try {
      const criada = await criarMovimentacaoApi(payload);
      setRefreshToken((prev) => prev + 1);
      return criada;
    } catch (err) {
      throw buildMutationError(err, 'Não foi possível cadastrar a movimentação.');
    } finally {
      setSubmitting(false);
    }
  }, []);

  const atualizarMovimentacao = useCallback(async (id, payload) => {
    setSubmitting(true);
    try {
      const atualizada = await atualizarMovimentacaoApi(id, payload);
      setEditingItem(null);
      setRefreshToken((prev) => prev + 1);
      return atualizada;
    } catch (err) {
      throw buildMutationError(err, 'Não foi possível atualizar a movimentação.');
    } finally {
      setSubmitting(false);
    }
  }, []);

  const excluirMovimentacao = useCallback(async (id) => {
    setSubmitting(true);
    try {
      await excluirMovimentacaoApi(id);
      setEditingItem((prev) => (prev?.id === id ? null : prev));
      setRefreshToken((prev) => prev + 1);
    } catch (err) {
      throw buildMutationError(err, 'Não foi possível excluir a movimentação.');
    } finally {
      setSubmitting(false);
    }
  }, []);

  return {
    filters,
    pagination,
    categorias,
    movimentacoes: movimentacoesPage.content ?? [],
    totalMovimentacoesFiltradas: movimentacoesPage.totalElements ?? 0,
    resumo,
    loading,
    submitting,
    error,
    filterValidationError,
    editingItem,
    setEditingItem,
    updateFilter,
    resetFilters,
    updatePagination,
    refresh: triggerRefresh,
    criarMovimentacao,
    atualizarMovimentacao,
    excluirMovimentacao,
  };
}
