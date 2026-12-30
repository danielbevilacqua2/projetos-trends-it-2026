import apiClient from './http/apiClient';

export async function listarCategorias(tipo = null, { signal } = {}) {
  const params = {};
  if (tipo) {
    params.tipo = tipo;
  }

  const response = await apiClient.get('/categorias', { params, signal });
  return response.data;
}
