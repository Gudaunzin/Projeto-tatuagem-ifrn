const API_URL = 'http://localhost:8000'; // Porta padrão do FastAPI

// Dados de teste idênticos aos INSERTs do seu banco (para testar antes do FastAPI estar pronto)
const MOCK_TATUADORES = [
  { id_tatuador: 'a0000000-0000-0000-0000-000000000001', nome: 'Marco Fênix', especialidades: 'Oriental, Old School' },
  { id_tatuador: 'a0000000-0000-0000-0000-000000000002', nome: 'Ana Sombra', especialidades: 'Blackwork, Fine Line' },
  { id_tatuador: 'a0000000-0000-0000-0000-000000000003', nome: 'Rafael Traço', especialidades: 'Realismo, Retratos' },
];

const MOCK_ESTILOS = [
  { id_estilo: 'e0000000-0000-0000-0000-000000000001', nome: 'Old School' },
  { id_estilo: 'e0000000-0000-0000-0000-000000000002', nome: 'Blackwork' },
  { id_estilo: 'e0000000-0000-0000-0000-000000000003', nome: 'Realismo' },
  { id_estilo: 'e0000000-0000-0000-0000-000000000004', nome: 'Fine Line' },
  { id_estilo: 'e0000000-0000-0000-0000-000000000005', nome: 'Oriental' },
];

export async function getTatuadores() {
  try {
    const res = await fetch(`${API_URL}/tatuadores`);
    if (!res.ok) throw new Error();
    return await res.json();
  } catch {
    console.warn('FastAPI offline — usando tatuadores de teste.');
    return MOCK_TATUADORES;
  }
}

export async function getEstilos() {
  try {
    const res = await fetch(`${API_URL}/estilos`);
    if (!res.ok) throw new Error();
    return await res.json();
  } catch {
    console.warn('FastAPI offline — usando estilos de teste.');
    return MOCK_ESTILOS;
  }
}

export async function criarAgendamento(formData) {
  const res = await fetch(`${API_URL}/agendamentos`, {
    method: 'POST',
    body: formData, // Envia como FormData para suportar upload de arquivos (referências e doc do responsável)
  });

  if (!res.ok) {
    const erro = await res.json().catch(() => ({ detail: 'Erro ao salvar agendamento' }));
    throw new Error(erro.detail || 'Erro no servidor');
  }

  return await res.json();
}