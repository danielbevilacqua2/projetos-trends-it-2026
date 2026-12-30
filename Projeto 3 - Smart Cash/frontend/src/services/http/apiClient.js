import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

export const apiClient = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error)
);

export function extractApiErrorMessage(error, fallbackMessage = 'Não foi possível comunicar com o servidor.') {
  if (error?.code === 'ERR_CANCELED') {
    return null;
  }

  const problemDetail = error?.response?.data;
  if (problemDetail?.detail) {
    return problemDetail.detail;
  }
  if (problemDetail?.title) {
    return problemDetail.title;
  }
  if (error?.message) {
    return error.message;
  }
  return fallbackMessage;
}

export default apiClient;
