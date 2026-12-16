import { apiRequest, BASE_URL } from './http';

const CHAVE = 'newgate-sessao';
export const carregarToken = () => sessionStorage.getItem(CHAVE);
export const salvarToken = token => sessionStorage.setItem(CHAVE, token);
export const apagarToken = () => sessionStorage.removeItem(CHAVE);

export const login = (email, senha) => apiRequest('/auth/login', {
  method: 'POST', body: JSON.stringify({ email, senha }),
});

export function privado(token, path, options = {}) {
  return apiRequest(path, { ...options, headers: { ...options.headers, Authorization: 'Bearer ' + token } });
}

export function query(obj) {
  const params = new URLSearchParams();
  Object.entries(obj).forEach(([k,v]) => {
    if (v !== '' && v !== null && v !== undefined) params.set(k, String(v));
  });
  return '?' + params;
}

export async function baixarArquivo(token, agendamento, arquivo) {
  const r = await fetch(BASE_URL + '/painel/agendamentos/' + agendamento + '/arquivos/' + arquivo.id, {
    headers: { Authorization: 'Bearer ' + token },
  });
  if (!r.ok) {
    const erro = new Error('Não foi possível baixar o arquivo.');
    erro.status = r.status;
    throw erro;
  }
  const url = URL.createObjectURL(await r.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = arquivo.nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
