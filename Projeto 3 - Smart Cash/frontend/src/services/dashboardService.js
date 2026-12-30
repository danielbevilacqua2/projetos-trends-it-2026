import apiClient from './http/apiClient';

export async function obterResumoDashboard({ dataInicio, dataFim } = {}, { signal } = {}) {
  const params = {};
  if (dataInicio) {
    params.dataInicio = dataInicio;
  }
  if (dataFim) {
    params.dataFim = dataFim;
  }

  const response = await apiClient.get('/dashboard/resumo', { params, signal });
  return response.data;
}
