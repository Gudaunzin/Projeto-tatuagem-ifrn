export const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

export function extrairMensagemErro(errorBody, status) {
  if (errorBody?.erro?.mensagem) {
    const campos = errorBody.erro.campos;
    if (campos && typeof campos === 'object') {
      const detalhes = Object.entries(campos)
        .map(([campo, msg]) => `${campo}: ${msg}`)
        .join(' | ');
      return detalhes ? `${errorBody.erro.mensagem} (${detalhes})` : errorBody.erro.mensagem;
    }
    return errorBody.erro.mensagem;
  }

  if (typeof errorBody?.detail === 'string') return errorBody.detail;
  if (typeof errorBody?.message === 'string') return errorBody.message;
  return `Erro HTTP ${status}`;
}

export async function apiRequest(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const erro = new Error(extrairMensagemErro(errorBody, response.status));
    erro.status = response.status;
    throw erro;
  }

  if (response.status === 204) return null;
  return await response.json();
}