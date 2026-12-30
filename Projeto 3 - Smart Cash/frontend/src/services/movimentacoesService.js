import apiClient from './http/apiClient';

export async function listarMovimentacoes(
  { dataInicio, dataFim, tipo, categoriaId, page = 0, size = 10, sort = 'dataMovimentacao,desc' } = {},
  { signal } = {}
) {
  const params = { page, size, sort };

  if (dataInicio) {
    params.dataInicio = dataInicio;
  }
  if (dataFim) {
    params.dataFim = dataFim;
  }
  if (tipo) {
    params.tipo = tipo;
  }
  if (categoriaId !== '' && categoriaId !== null && categoriaId !== undefined) {
    params.categoriaId = categoriaId;
  }

  const response = await apiClient.get('/movimentacoes', { params, signal });
  return response.data;
}

export async function criarMovimentacao(payload) {
  const response = await apiClient.post('/movimentacoes', payload);
  return response.data;
}

export async function atualizarMovimentacao(id, payload) {
  const response = await apiClient.put(`/movimentacoes/${id}`, payload);
  return response.data;
}

export async function excluirMovimentacao(id) {
  await apiClient.delete(`/movimentacoes/${id}`);
}
